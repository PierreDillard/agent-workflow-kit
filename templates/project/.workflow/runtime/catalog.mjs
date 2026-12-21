import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { assertKeys, readJson, safePath } from './paths.mjs';

export const officialModules = ['tasks', 'memory', 'continuity', 'quality', 'bugs', 'reporting', 'exploration', 'learning', 'knowledge'];
const moduleIdPattern = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const versionPattern = /^\d+\.\d+\.\d+$/;
const dependencyPattern = /^(?:\*|\^?\d+\.\d+\.\d+)$/;
const points = ['session-start', 'task-validation', 'before-handoff'];
// Named places of the generated project-workflow skill where a module can route one of its skills.
export const routeSlots = {
  question: ['answer'],
  audit: ['review'],
  planning: ['explore', 'task'],
  bug: ['diagnose', 'probe'],
  implementation: ['prepare', 'design', 'gates', 'contract', 'before-edit', 'after-checks'],
  closure: ['record'],
  handoff: ['relay'],
  merge: ['before-merge', 'after-merge'],
};

export function validateManifest(manifest) {
  assertKeys(manifest, ['schemaVersion', 'id', 'version', 'description', 'requires', 'skills', 'files', 'rules', 'hooks', 'checks', 'config', 'routes'], 'manifest');
  if (manifest.schemaVersion !== 1 || typeof manifest.id !== 'string' || manifest.id === 'core' || !moduleIdPattern.test(manifest.id) || (typeof manifest.version !== 'string' || !versionPattern.test(manifest.version)) ||
      typeof manifest.description !== 'string' || !manifest.description.trim()) throw new Error('Invalid module identity or schemaVersion');
  for (const field of ['skills', 'files', 'rules', 'hooks', 'checks', 'routes']) {
    if (manifest[field] !== undefined && !Array.isArray(manifest[field])) throw new Error(`Invalid ${field}`);
  }
  assertKeys(manifest.requires ?? {}, Object.keys(manifest.requires ?? {}), 'requires');
  for (const [moduleId, version] of Object.entries(manifest.requires ?? {})) {
    if (!moduleIdPattern.test(moduleId) || typeof version !== 'string' || !dependencyPattern.test(version)) throw new Error(`Invalid dependency: ${moduleId}`);
  }
  assertKeys(manifest.config ?? {}, Object.keys(manifest.config ?? {}), 'config');
  for (const [key, value] of Object.entries(manifest.config ?? {})) {
    if (!moduleIdPattern.test(key) || typeof value !== 'string') throw new Error(`Invalid config: ${key}`);
  }
  for (const skill of manifest.skills ?? []) {
    assertKeys(skill, ['name', 'source', 'global'], 'skill');
    if (typeof skill.name !== 'string' || !moduleIdPattern.test(skill.name) || typeof skill.source !== 'string' ||
        (skill.global !== undefined && typeof skill.global !== 'boolean')) throw new Error('Invalid skill');
  }
  const skillNames = new Set((manifest.skills ?? []).map(skill => skill.name));
  const routed = new Set();
  for (const route of manifest.routes ?? []) {
    assertKeys(route, ['intent', 'slot', 'skill', 'trigger'], 'route');
    if (!routeSlots[route.intent]?.includes(route.slot)) throw new Error(`Invalid route slot: ${route.intent}.${route.slot}`);
    if (!skillNames.has(route.skill)) throw new Error(`Route names a skill the module does not own: ${route.skill}`);
    // Markers delimit route text in project-workflow sources; a trigger stays a plain sentence fragment.
    if (route.trigger !== undefined && (typeof route.trigger !== 'string' || !route.trigger.trim() || /[|{}\n]/.test(route.trigger))) throw new Error(`Invalid route trigger: ${route.skill}`);
    const key = `${route.intent}.${route.slot}.${route.skill}`;
    if (routed.has(key)) throw new Error(`Duplicate route: ${key}`);
    routed.add(key);
  }
  for (const file of manifest.files ?? []) {
    assertKeys(file, ['source', 'target', 'editable'], 'file');
    if (typeof file.source !== 'string' || typeof file.target !== 'string' ||
        (file.editable !== undefined && typeof file.editable !== 'boolean')) throw new Error('Invalid file');
  }
  for (const rule of manifest.rules ?? []) {
    assertKeys(rule, ['id', 'source', 'point', 'when'], 'rule');
    if (typeof rule.id !== 'string' || !moduleIdPattern.test(rule.id) || typeof rule.source !== 'string' || !points.includes(rule.point)) throw new Error('Invalid rule');
  }
  for (const hook of manifest.hooks ?? []) {
    assertKeys(hook, ['id', 'path', 'runner', 'args', 'point', 'when'], 'hook');
    if (typeof hook.id !== 'string' || !moduleIdPattern.test(hook.id) || typeof hook.path !== 'string' || !['bash', 'node'].includes(hook.runner) ||
        hook.point !== 'session-start' || !Array.isArray(hook.args ?? []) ||
        (hook.args ?? []).some(argument => typeof argument !== 'string')) throw new Error('Invalid hook');
  }
  for (const group of [manifest.rules ?? [], manifest.hooks ?? []]) {
    const identifiers = new Set();
    for (const contribution of group) {
      if (identifiers.has(contribution.id)) throw new Error(`Duplicate contribution: ${contribution.id}`);
      identifiers.add(contribution.id);
      if (!Array.isArray(contribution.when ?? []) || (contribution.when ?? []).some(moduleId => typeof moduleId !== 'string' || !moduleIdPattern.test(moduleId))) throw new Error('Invalid condition');
    }
  }
  for (const check of manifest.checks ?? []) {
    assertKeys(check, ['path', 'pattern', 'type', 'maxBytes', 'level'], 'check');
    // Patterns match user-created files and links point to user content: the kit can only warn about them.
    if ((check.path === undefined) === (check.pattern === undefined) || typeof (check.path ?? check.pattern) !== 'string' ||
        !['file', 'json', 'timezone', 'links', 'index'].includes(check.type) || !['fail', 'warn'].includes(check.level ?? 'fail') ||
        ((check.pattern !== undefined || check.type === 'links' || check.type === 'index') && check.level !== 'warn') ||
        (check.maxBytes !== undefined && (!Number.isInteger(check.maxBytes) || check.maxBytes < 1))) throw new Error('Invalid check');
  }
  return manifest;
}

// The single verification of a declarative check, shared by install, add, update and doctor.
export function verifyCheck(check, path, content, projectRoot) {
  if (check.maxBytes && content.length > check.maxBytes) throw new Error(`Size limit exceeded: ${path}`);
  if (check.type === 'links' || check.type === 'index') {
    const broken = relativeLinks(content.toString()).filter(target => !existsSync(join(resolve(projectRoot), dirname(path), target)));
    if (broken.length) throw new Error(`Broken link in ${path}: ${broken.join(', ')}`);
  }
  // An index routes, it never holds content: every table row must link to the annex that owns it.
  if (check.type === 'index') {
    const lines = content.toString().split('\n').map(line => line.trim());
    const separator = line => /^\|[\s:|-]+\|$/.test(line);
    const unrouted = lines.flatMap((line, position) => line.startsWith('|') && !separator(line) &&
      !separator(lines[position + 1] ?? '') && !/\]\([^)]+\)/.test(line) ? [position + 1] : []);
    if (unrouted.length) throw new Error(`Index row without annex link in ${path}: line ${unrouted.join(', ')}`);
  }
  if (check.type === 'json' || check.type === 'timezone') {
    const value = JSON.parse(content);
    if (check.type === 'timezone') new Intl.DateTimeFormat('en', { timeZone: value.timezone });
  }
}

export function loadCatalog(moduleDirectories, explicitSources) {
  const catalog = new Map();
  function addSource(source) {
    const directory = resolve(source);
    const manifest = validateManifest(readJson(safePath(directory, 'module.json')));
    if (catalog.has(manifest.id) && catalog.get(manifest.id).directory !== directory) throw new Error(`Duplicate module identity: ${manifest.id}`);
    catalog.set(manifest.id, { manifest, directory });
    return manifest.id;
  }
  for (const directory of moduleDirectories) {
    for (const name of readdirSync(directory).sort()) {
      const source = safePath(directory, name);
      if (existsSync(join(source, 'module.json'))) addSource(source);
    }
  }
  const explicit = explicitSources.map(addSource);
  return { catalog, explicit };
}

// `*` accepts any version, `^X.Y.Z` the same major from X.Y.Z onwards, and a bare version only itself.
export function satisfiesVersion(version, required) {
  if (required === '*') return true;
  if (!required.startsWith('^')) return version === required;
  const [major, minor, patch] = version.split('.').map(Number);
  const [requiredMajor, requiredMinor, requiredPatch] = required.slice(1).split('.').map(Number);
  return major === requiredMajor && (minor > requiredMinor || (minor === requiredMinor && patch >= requiredPatch));
}

export function resolveModules(catalog, selected, installed = []) {
  const known = new Map(installed.map(module => [module.id, module]));
  const ordered = [];
  const visiting = new Set();
  const visited = new Set();
  function visit(moduleId, requiredVersion = '*', requiredBy = null) {
    const manifest = known.get(moduleId) ?? catalog.get(moduleId)?.manifest;
    if (!manifest && requiredBy) throw new Error(`Missing module dependency: ${moduleId} (required by ${requiredBy})`);
    if (!manifest) throw new Error(`Unknown module: ${moduleId} (not in the installed modules or available catalogs)`);
    if (!satisfiesVersion(manifest.version, requiredVersion)) throw new Error(`Incompatible version: ${moduleId} requires ${requiredVersion}, found ${manifest.version}`);
    if (visiting.has(moduleId)) throw new Error(`Module dependency cycle: ${moduleId}`);
    if (visited.has(moduleId)) return;
    visiting.add(moduleId);
    for (const [dependency, version] of Object.entries(manifest.requires ?? {}).sort()) visit(dependency, version, moduleId);
    visiting.delete(moduleId);
    visited.add(moduleId);
    ordered.push(manifest);
  }
  for (const moduleId of [...known.keys(), ...selected].sort()) visit(moduleId);
  return ordered;
}

// Markdown link targets that name a local file: URLs, anchors and absolute paths are left out.
function relativeLinks(markdown) {
  return [...markdown.matchAll(/\]\((<[^>]+>|[^)\s]+)[^)]*\)/g)]
    .map(match => decodeURIComponent(match[1].replace(/^<|>$/g, '').split('#')[0]))
    .filter(target => target && !target.startsWith('/') && !/^[a-z][a-z0-9+.-]*:/i.test(target));
}
