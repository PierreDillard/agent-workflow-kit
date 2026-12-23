import { readFileSync, existsSync, lstatSync, accessSync, constants } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { digest, safePath, readJson, expandPattern } from './paths.mjs';
import { resolveModules, verifyCheck } from './catalog.mjs';
import { guidance } from './guidance.mjs';
import { locateInstallation } from './layout.mjs';

export function loadState(projectRoot) {
  const layout = locateInstallation(projectRoot);
  if (!layout) throw new Error('Workflow kit is not installed in this project');
  const state = readJson(safePath(projectRoot, layout.inventory));
  if (state.schemaVersion !== 1 || !Array.isArray(state.modules) || !Array.isArray(state.files)) throw new Error('Installation has no compatible module inventory; explicit migration required');
  if (!layout.legacy && `${state.configuration?.tasksDirectory}/.workflow` !== layout.kit) throw new Error(`Inventory does not belong to ${layout.kit}`);
  return { state, layout };
}

export function checkPrecommit(projectRoot) {
  const hook = execFileSync('git', ['-C', projectRoot, 'rev-parse', '--git-path', 'hooks/pre-commit'], { encoding: 'utf8' }).trim();
  try { accessSync(resolve(projectRoot, hook), constants.X_OK); }
  catch { throw new Error('Required executable pre-commit hook missing'); }
}

// Git keeps only the executable bit: a checkout under umask 002 turns a recorded 0644 into 0664.
export const isExecutable = mode => (mode & 0o100) !== 0;

export function checkState(state, roots) {
  resolveModules(new Map(), [], state.modules);
  for (const file of state.files) {
    const path = safePath(roots[file.root], file.path);
    const content = readFileSync(path);
    if (!file.editable && (digest(content) !== file.sha256 || isExecutable(lstatSync(path).mode) !== isExecutable(file.mode))) throw new Error(`Managed file changed: ${file.root}:${file.path}`);
  }
  // The generated project-workflow skill may only send the agent to installed skills.
  for (const module of state.modules) for (const route of module.routes ?? []) {
    for (const client of ['.claude', '.codex']) if (!state.files.some(file => file.root === 'project' && file.path === `${client}/skills/${route.skill}/SKILL.md`)) {
      throw new Error(`Routed skill not installed: ${client}/skills/${route.skill} (${module.id})`);
    }
  }
  const warnings = [];
  for (const module of state.modules) for (const check of module.checks) {
    for (const path of check.pattern ? expandPattern(roots.project, check.pattern) : [check.path]) {
      try { verifyCheck(check, path, readFileSync(safePath(roots.project, path)), roots.project); }
      catch (error) { if (check.level !== 'warn') throw error; warnings.push(error.message); }
    }
  }
  for (const filename of ['CLAUDE.md', 'AGENTS.md']) if (!readFileSync(safePath(roots.project, filename), 'utf8').includes('<!-- workflow-kit:start -->')) throw new Error(`Workflow pointer missing: ${filename}`);
  if (state.configuration.requirePrecommit) checkPrecommit(roots.project);
  return warnings;
}

// Only inspect known installed skill names at the client discovery paths. Personal
// files are never managed here, and a matching entry does not prove which copy a client selects.
function skillCopyWarnings(state, roots) {
  const warnings = [];
  const projectSkills = state.files.filter(file => file.root === 'project' &&
    /^\.(claude|codex)\/skills\/[^/]+\/SKILL\.md$/.test(file.path));
  for (const skill of projectSkills) {
    const candidates = [{ root: 'user', path: skill.path }];
    if (skill.path.startsWith('.codex/')) {
      const agentsPath = skill.path.replace('.codex/', '.agents/');
      candidates.push({ root: 'user', path: agentsPath }, { root: 'project', path: agentsPath });
    }
    for (const candidate of candidates) {
      if (state.files.some(file => file.root === candidate.root && file.path === candidate.path)) continue;
      const location = `${candidate.root}:${candidate.path}`;
      try {
        const path = safePath(roots[candidate.root], candidate.path);
        const metadata = lstatSync(path);
        if (!metadata.isFile()) {
          warnings.push(`Unverified skill copy: ${location} (not a regular SKILL.md)`);
          continue;
        }
        const projectSize = lstatSync(safePath(roots.project, skill.path)).size;
        const matches = metadata.size === projectSize && digest(readFileSync(path)) === skill.sha256;
        warnings.push(`Unmanaged skill copy: ${location} (${matches ? 'matching SKILL.md' : 'different SKILL.md'}; project:${skill.path})`);
      } catch (error) {
        if (error.code === 'ENOENT' || error.code === 'ENOTDIR') continue;
        warnings.push(`Unverified skill copy: ${location} (path not safely readable)`);
      }
    }
  }
  return warnings;
}

export function doctor(projectRoot, userRoot) {
  try {
    const { state, layout } = loadState(projectRoot);
    const roots = { project: projectRoot, user: userRoot ?? state.configuration.userRoot };
    const warnings = checkState(state, roots);
    warnings.push(...skillCopyWarnings(state, roots));
    console.log(guidance(state.configuration.guidance));
    console.log(`ok    ${state.modules.length} modules; managed files, mirrors, dependencies and declarative checks`);
    if (layout.legacy) warnings.push('0.1 root-level layout; run the kit update to move it into the task directory');
    for (const warning of warnings) console.log(`warn  ${warning}`);
    console.log(`workflow-doctor: 0 failure(s), ${warnings.length} warning(s)`);
  } catch (error) { console.error(`FAIL  ${error.message}\nworkflow-doctor: 1 failure(s)`); process.exitCode = 1; }
}

export function sessionStart(projectRoot) {
  const { state } = loadState(projectRoot);
  const moduleIds = new Set(state.modules.map(module => module.id));
  let branch = '';
  try { branch = execFileSync('git', ['-C', projectRoot, 'branch', '--show-current'], { encoding: 'utf8' }).trim(); } catch { /* Detached/non-Git staging has no branch pointers. */ }
  const tasksDirectory = state.configuration.tasksDirectory;
  if (branch) {
    console.log(`Workflow context for branch ${branch}`);
    if (state.configuration.branchStrategy === 'flat' && branch === state.configuration.defaultBranch) {
      console.log('Before development writes, use branch-router to select and check a dedicated branch.');
    }
    const safeBranch = branch.replaceAll('/', '-');
    const pointers = [
      ['tasks', `${tasksDirectory}/todo/${safeBranch}/README.md`],
      ['memory', `${tasksDirectory}/PROJECT_MEMORY.md`],
      ['memory', `${tasksDirectory}/memory/${safeBranch}.md`],
      ['continuity', `${tasksDirectory}/handoff/${safeBranch}.md`],
    ];
    for (const [moduleId, path] of pointers) if (moduleIds.has(moduleId) && existsSync(safePath(projectRoot, path))) {
      if (moduleId !== 'continuity' || Date.now() - lstatSync(safePath(projectRoot, path)).mtimeMs < 14 * 86400000) console.log(path);
    }
  }
  for (const module of state.modules) for (const hook of module.hooks) {
    if (!(hook.when ?? []).every(moduleId => moduleIds.has(moduleId))) continue;
    const record = state.files.find(file => file.root === 'project' && file.owner === module.id && file.path === hook.path && !file.editable);
    const script = safePath(projectRoot, hook.path);
    if (!record || digest(readFileSync(script)) !== record.sha256) throw new Error(`Hook changed: ${hook.path}`);
    execFileSync(hook.runner, [script, ...hook.args], { cwd: projectRoot, stdio: 'inherit', timeout: 10000 });
  }
}
