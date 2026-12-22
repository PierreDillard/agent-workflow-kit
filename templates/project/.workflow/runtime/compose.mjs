import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { digest, readTree, safePath } from './paths.mjs';
import { layoutFor } from './layout.mjs';
import { guidance } from './guidance.mjs';
import { routeSlots } from './catalog.mjs';

const reservedTargets = ['.workflow', '.git', '.workflow-kit.env', '.workflow-kit.json', 'CLAUDE.md', 'AGENTS.md', '.claude/settings.json', '.codex/hooks.json'];

function render(content, variables, path) {
  function replace(text) {
    return text.replace(/\{\{([^{}]+)\}\}/g, (_, name) => {
      if (!Object.hasOwn(variables, name)) throw new Error(`Unknown placeholder: ${name}`);
      return variables[name];
    });
  }
  if (path.endsWith('.json')) {
    function walk(value) {
      if (typeof value === 'string') return replace(value);
      if (Array.isArray(value)) return value.map(walk);
      if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, child]) => [replace(key), walk(child)]));
      return value;
    }
    return Buffer.from(JSON.stringify(walk(JSON.parse(content)), null, 2) + '\n');
  }
  if (!content.includes('{{')) return content;
  return Buffer.from(replace(new TextDecoder('utf-8', { fatal: true }).decode(content)));
}

function templateVariables(configuration) {
  return { TASKS_DIR: configuration.tasksDirectory, KIT_DIR: layoutFor(configuration.tasksDirectory).kit, REPORT_TIMEZONE: configuration.reportTimezone };
}

export function materializeModule(source, configuration, settings) {
  const manifest = source.manifest;
  const entries = [];
  const layout = layoutFor(configuration.tasksDirectory);
  const variables = templateVariables(configuration);
  const moduleSettings = { ...(manifest.config ?? {}) };
  for (const [key, value] of Object.entries(settings)) {
    if (!key.startsWith(`${manifest.id}.`)) continue;
    const setting = key.slice(manifest.id.length + 1);
    if (!(setting in moduleSettings)) throw new Error(`Unknown module setting: ${key}`);
    moduleSettings[setting] = value;
  }
  for (const [key, value] of Object.entries(moduleSettings)) variables[`${manifest.id}.${key}`] = value;
  const expandPath = path => render(Buffer.from(path), variables, '').toString();
  function addFile(file, target, editable = false, root = 'project') {
    safePath('/', target);
    entries.push({ root, path: target, content: render(file.content, variables, target), mode: file.mode,
      owner: manifest.id, editable });
  }
  const components = [];
  for (const skill of manifest.skills ?? []) {
    const files = readTree(source.directory, skill.source);
    if (!files.some(file => file.path === `${skill.source}/SKILL.md`)) throw new Error(`Missing SKILL.md: ${skill.name}`);
    const frontmatter = files.find(file => file.path === `${skill.source}/SKILL.md`).content.toString();
    if (!frontmatter.startsWith('---\n') || !new RegExp(`^name: ${skill.name}$`, 'm').test(frontmatter) || !/^description: .+/m.test(frontmatter)) throw new Error(`Invalid skill frontmatter: ${skill.name}`);
    for (const file of files) {
      const relativePath = file.path.slice(skill.source.length + 1);
      for (const client of ['.claude', '.codex']) {
        addFile(file, `${client}/skills/${skill.name}/${relativePath}`);
        if (skill.global && configuration.installGlobalSkills) addFile(file, `${client}/skills/${skill.name}/${relativePath}`, false, 'user');
      }
    }
    components.push({ name: skill.name, class: 'project-template' });
  }
  for (const mapping of manifest.files ?? []) {
    const files = readTree(source.directory, mapping.source);
    const isSingleFile = files.length === 1 && files[0].path === mapping.source;
    const target = expandPath(mapping.target);
    const isKitScript = target.startsWith(`${layout.scripts}/`);
    if (!isKitScript && ([...reservedTargets, layout.kit].some(reserved => target === reserved || target.startsWith(`${reserved}/`)) ||
        target.startsWith('.claude/skills/') || target.startsWith('.codex/skills/'))) throw new Error(`Reserved target: ${target}`);
    if (!(isKitScript || target.startsWith(`${configuration.tasksDirectory}/`) ||
          target.startsWith('.claude/agents/'))) throw new Error(`Target outside managed destinations: ${target}`);
    for (const file of files) {
      const destination = isSingleFile ? target : posix.join(target, file.path.slice(mapping.source.length + 1));
      addFile(file, destination, mapping.editable ?? false);
      if (destination.startsWith('.claude/agents/') && destination.endsWith('.md')) components.push({ name: posix.basename(destination, '.md'), class: 'project-agent' });
    }
  }
  const rules = (manifest.rules ?? []).map(rule => {
    const path = `${layout.kit}/modules/${manifest.id}/rules/${rule.id}.md`;
    addFile({ content: readFileSync(safePath(source.directory, rule.source)), mode: 0o644 }, path);
    return { id: rule.id, path, point: rule.point, when: rule.when ?? [] };
  });
  const hooks = (manifest.hooks ?? []).map(hook => ({ ...hook, path: expandPath(hook.path), args: (hook.args ?? []).map(expandPath) }));
  for (const hook of hooks) if (!entries.some(entry => entry.root === 'project' && entry.path === hook.path && !entry.editable)) throw new Error(`Hook must reference a module-owned managed file: ${hook.path}`);
  const checks = (manifest.checks ?? []).map(check => check.pattern ? { ...check, pattern: expandPath(check.pattern) } : { ...check, path: expandPath(check.path) });
  for (const check of checks) if (check.path && !entries.some(entry => entry.root === 'project' && entry.path === check.path)) throw new Error(`Check must reference an owned file: ${check.path}`);
  const fingerprint = digest(JSON.stringify(manifest) + entries.map(entry => `${entry.root}:${entry.path}:${entry.mode}:${digest(entry.content)}`).join('\n'));
  const routes = (manifest.routes ?? []).map(route => ({ intent: route.intent, slot: route.slot, skill: route.skill, ...(route.trigger ? { trigger: route.trigger } : {}) }));
  return { entries, module: { id: manifest.id, version: manifest.version, requires: manifest.requires ?? {}, rules, hooks, checks,
    components, routes, settings: moduleSettings, fingerprint } };
}

export function composeRules(modules, getContent, layout, projectGuidance) {
  const activeIds = new Set(modules.map(module => module.id));
  const base = getContent(layout.baseRules).toString();
  const fallback = `\nUnless the user specifies a session level, use this setting for skills with optional help. ${guidance(projectGuidance)}\n`;
  const sections = [base, fallback, `\n## Installed modules\n\n${modules.map(module => `${module.id}@${module.version}`).join(', ')}\n`];
  for (const point of ['session-start', 'task-validation', 'before-handoff']) {
    const rules = modules.flatMap(module => module.rules.filter(rule => rule.point === point &&
      (rule.when ?? []).every(moduleId => activeIds.has(moduleId))).map(rule => ({ ...rule, moduleId: module.id })));
    if (!rules.length) continue;
    sections.push(`\n## ${point}\n`);
    for (const rule of rules) sections.push(`\n<!-- module:${rule.moduleId}/${rule.id} -->\n${getContent(rule.path).toString()}\n`);
  }
  return Buffer.from(sections.join(''));
}

export function composeComponents(modules) {
  const components = new Map(['branch-router', 'doc-pattern', 'project-workflow', 'workflow-doctor'].map(name => [name, 'project-template']));
  for (const module of modules) for (const component of module.components) {
    if (components.has(component.name)) throw new Error(`Duplicate skill: ${component.name}`);
    components.set(component.name, component.class);
  }
  return Buffer.from('component\tclass\tdependencies\tpurpose\n' + [...components].map(([name, classification]) => `${name}\t${classification}\t-\tModule-managed component`).join('\n') + '\n');
}

export const workflowSkillSource = 'core/skills/project-workflow';

// Route markers in the project-workflow sources, resolved against installed modules only:
//   {{route:INTENT.SLOT|PREFIX|CONJUNCTION|SUFFIX}}  inline list, empty when the slot has no route;
//   {{routes:INTENT.SLOT}}                           alone on a line, one bullet per route;
//   {{when:INTENT.SLOT[,INTENT.SLOT]|TEXT}}           TEXT only when one of the slots has a route.
// Slots are filled in module resolution order, then manifest order.
export function renderWorkflowSource(text, modules) {
  const slotsOf = new Map();
  for (const module of modules) for (const route of module.routes ?? []) {
    const key = `${route.intent}.${route.slot}`;
    if (!slotsOf.has(key)) slotsOf.set(key, []);
    slotsOf.get(key).push(route);
  }
  const knownSlot = key => {
    const [intent, slot] = key.split('.');
    if (!routeSlots[intent]?.includes(slot)) throw new Error(`Unknown route slot in project-workflow: ${key}`);
    return slotsOf.get(key) ?? [];
  };
  const item = route => `\`${route.skill}\`${route.trigger ? ` ${route.trigger}` : ''}`;
  const list = (items, conjunction) => items.length < 2 ? items.join('') :
    `${items.slice(0, -1).join(', ')}${conjunction}${items.at(-1)}`;
  const lines = [];
  for (const line of text.split('\n')) {
    const block = /^\{\{routes:([a-z.-]+)\}\}$/.exec(line.trim());
    if (block) {
      for (const route of knownSlot(block[1])) lines.push(`- ${item(route)}${/[.!?]$/.test(route.trigger ?? '') ? '' : '.'}`);
      continue;
    }
    const rendered = line
      .replace(/\{\{route:([a-z.-]+)\|([^|{}]*)\|([^|{}]*)\|([^|{}]*)\}\}/g, (_, key, prefix, conjunction, suffix) => {
        const routes = knownSlot(key);
        return routes.length ? `${prefix}${list(routes.map(item), conjunction)}${suffix}` : '';
      })
      .replace(/\{\{when:([a-z.,-]+)\|([^{}]*)\}\}/g, (_, keys, conditional) =>
        keys.split(',').some(key => knownSlot(key).length) ? conditional : '');
    // A line made only of markers that all rendered empty disappears.
    if (rendered.trim() === '' && line.trim() !== '') continue;
    lines.push(rendered === line ? line : /^ */.exec(line)[0] + rendered.trim());
  }
  const result = lines.join('\n').replace(/\n{3,}/g, '\n\n');
  return text.endsWith('\n') ? `${result.replace(/\n+$/, '')}\n` : result;
}

// project-workflow is generated for each project: it names only the skills of installed modules.
export function composeWorkflowSkill(kitRoot, modules, configuration) {
  const variables = templateVariables(configuration);
  const entries = [];
  for (const file of readTree(kitRoot, workflowSkillSource)) {
    const relativePath = file.path.slice(workflowSkillSource.length + 1);
    const path = `.claude/skills/project-workflow/${relativePath}`;
    const source = path.endsWith('.md') ? Buffer.from(renderWorkflowSource(new TextDecoder('utf-8', { fatal: true }).decode(file.content), modules)) : file.content;
    const content = render(source, variables, path);
    for (const client of ['.claude', '.codex']) entries.push({ root: 'project', path: path.replace('.claude/', `${client}/`), content, mode: file.mode, owner: 'core', editable: false });
  }
  return entries;
}

// Shared by first installation and update; project configuration stays outside this package.
export function materializeCore(kitRoot, configuration) {
  const layout = layoutFor(configuration.tasksDirectory);
  const variables = templateVariables(configuration);
  const entries = [];
  // The runtime is copied byte for byte: its sources contain template syntax of their own.
  const sources = [
    ['core/skills', '.claude/skills', true], ['core/scripts', layout.scripts, false], ['core/hooks', layout.hooks, false],
    ['templates/project/.workflow/runtime', layout.runtime, false],
    ['templates/project/.workflow/base-rules.md', layout.baseRules, true],
    ['templates/project/.claude/settings.json', '.claude/settings.json', true],
    ['templates/project/.codex/hooks.json', '.codex/hooks.json', true],
  ];
  for (const [source, target, rendered] of sources) for (const file of readTree(kitRoot, source)) {
    if (file.path.startsWith(`${workflowSkillSource}/`)) continue;
    const path = file.path === source ? target : `${target}/${file.path.slice(source.length + 1)}`;
    const content = rendered ? render(file.content, variables, path) : file.content;
    entries.push({ root: 'project', path, content, mode: file.mode, owner: 'core', editable: false });
    if (path.startsWith('.claude/skills/')) entries.push({ root: 'project', path: path.replace('.claude/', '.codex/'), content, mode: file.mode, owner: 'core', editable: false });
  }
  return entries;
}
