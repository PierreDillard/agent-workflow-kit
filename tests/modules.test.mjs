import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, lstatSync, existsSync, rmSync, symlinkSync, cpSync, chmodSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { installOrAdd } from '../templates/project/.workflow/runtime/manage.mjs';
import { updateKit } from '../templates/project/.workflow/runtime/update.mjs';
import { loadCatalog, officialModules, resolveModules } from '../templates/project/.workflow/runtime/catalog.mjs';
import { renderWorkflowSource } from '../templates/project/.workflow/runtime/compose.mjs';

const repository = resolve(new URL('..', import.meta.url).pathname);
// Fixtures use a nested TASKS_DIR with spaces; the kit lives inside it.
const kit = 'planning notes/tasks/.workflow';
const tasksDirectory = 'planning notes/tasks';
const rendered = text => text.replaceAll('{{KIT_DIR}}', kit).replaceAll('{{TASKS_DIR}}', tasksDirectory);
// The project-workflow file the kit generates for the given modules, from a kit checkout.
function generatedWorkflow(moduleIds, file = 'SKILL.md', kitRoot = repository) {
  const { catalog } = loadCatalog([join(kitRoot, 'modules')], []);
  const modules = resolveModules(catalog, moduleIds).map(manifest => ({ id: manifest.id, routes: manifest.routes ?? [] }));
  return rendered(renderWorkflowSource(readFileSync(join(kitRoot, 'core/skills/project-workflow', file), 'utf8'), modules));
}

function command(executable, args, expectedSuccess = true, environment = {}) {
  const result = spawnSync(executable, args, { cwd: repository, encoding: 'utf8', env: { ...process.env, ...environment } });
  const output = result.stdout + result.stderr;
  if (expectedSuccess) assert.equal(result.status, 0, output);
  else assert.notEqual(result.status, 0, output);
  return output;
}

function fixture(context, configuration = '') {
  const root = mkdtempSync(join(tmpdir(), 'workflow-module-test-'));
  // Retries absorb a Git process still writing in a fixture repository when cleanup starts.
  context.after(() => rmSync(root, { recursive: true, force: true, maxRetries: 5 }));
  const project = join(root, 'project with spaces');
  const user = join(root, 'user with spaces');
  mkdirSync(project); mkdirSync(user);
  command('git', ['-C', project, 'init', '-q']);
  const config = join(root, 'project.env');
  writeFileSync(config, `PROJECT_NAME=Module fixture\nTASKS_DIR=planning notes/tasks\nINSTALL_GLOBAL_SKILLS=false\n${configuration}`);
  return { root, project, user, config };
}

function install(setup, extra = [], expectedSuccess = true) {
  return command('bash', ['install.sh', '--target', setup.project, '--user-root', setup.user, '--non-interactive', '--config', setup.config, ...extra], expectedSuccess);
}
function add(setup, extra, expectedSuccess = true) {
  return command('bash', ['module.sh', 'add', '--target', setup.project, ...extra], expectedSuccess);
}
function state(setup) { return JSON.parse(readFileSync(join(setup.project, kit, 'kit.json'))); }
function read(setup, path) { return readFileSync(join(setup.project, path), 'utf8'); }
function snapshot(root) {
  const result = {};
  function visit(directory, prefix = '') {
    for (const name of readdirSync(directory).sort()) {
      if (name === '.git') continue;
      const relative = prefix + name;
      const absolute = join(directory, name);
      const metadata = lstatSync(absolute);
      result[relative] = metadata.isDirectory() ? 'directory' : `${metadata.mode}:${readFileSync(absolute).toString('base64')}`;
      if (metadata.isDirectory()) visit(absolute, relative + '/');
    }
  }
  visit(root);
  return result;
}
function makeModule(setup, moduleId, overrides = {}) {
  const source = join(setup.root, 'catalog', moduleId);
  mkdirSync(join(source, 'skills', moduleId), { recursive: true });
  writeFileSync(join(source, 'skills', moduleId, 'SKILL.md'), `---\nname: ${moduleId}\ndescription: Test external module.\n---\n\nUse only on request.\n`);
  writeFileSync(join(source, 'module.json'), JSON.stringify({ schemaVersion: 1, id: moduleId, version: '1.0.0', description: 'External test module', skills: [{ name: moduleId, source: `skills/${moduleId}` }], ...overrides }));
  return source;
}

const canUsePseudoTerminal = spawnSync('script', ['--version'], { encoding: 'utf8' }).status === 0;
const questionnaireTestOptions = { skip: canUsePseudoTerminal ? false : 'requires the util-linux script command' };

function answerQuestionnaire(setup, answers, dryRun = false) {
  const scriptCommand = 'exec "$AWK_TEST_NODE" "$AWK_TEST_CLI" init --target "$AWK_TEST_PROJECT" ' +
    '--user-root "$AWK_TEST_USER" --config "$AWK_TEST_CONFIG" --profile minimal --local' +
    (dryRun ? ' --dry-run' : '');
  return spawnSync('script', ['-q', '-e', '-c', scriptCommand, '/dev/null'], {
    cwd: repository, encoding: 'utf8', input: answers, timeout: 10000,
    env: { ...process.env, TERM: 'dumb', AWK_TEST_NODE: process.execPath, AWK_TEST_CLI: join(repository, 'bin/ants.mjs'),
      AWK_TEST_PROJECT: setup.project, AWK_TEST_USER: setup.user, AWK_TEST_CONFIG: setup.config },
  });
}

function answerLines(answers) { return answers.join('\n') + '\n'; }

test('interactive init always asks about commands, verification phases and local startup', questionnaireTestOptions, context => {
  const setup = fixture(context, 'LINT_COMMAND=exit 99\n');
  const answers = [
    '', '', '', '', 'work/', 'develop/team', '', 'qa/custom', '',
    "printf '%s' 'built successfully' > build-ran",
    'touch test-ran', ':skip', 'touch quick-ran', 'touch delivery-ran', 'touch dev-ran',
    'local database', 'http://localhost:3000/health',
  ];
  const result = answerQuestionnaire(setup, answerLines(answers));
  assert.equal(result.status, 0, result.error ?? result.stdout + result.stderr);
  for (const prompt of [/Build command/, /Test command/, /Lint command .*\[exit 99\]/, /Quick check after an edit/,
    /Local check command required before a PR or merge/, /Local start command/, /How to tell the project is ready/]) {
    assert.match(result.stdout, prompt);
  }
  assert.doesNotMatch(result.stdout, /changed package|Acceptance check command|Branches requiring a PR|Performance metric/);
  const environment = read(setup, `${kit}/kit.env`);
  assert.match(environment, /FEATURE_BRANCH_PREFIX='work\/'/);
  assert.match(environment, /DEVELOPMENT_BRANCH='develop\/team'/);
  assert.match(environment, /TEST_BRANCH='qa\/custom'/);
  assert.match(environment, /LINT_COMMAND=''\n/);
  assert.match(environment, /DEV_SERVICES='local database'/);
  assert.match(environment, /DEV_READY='http:\/\/localhost:3000\/health'/);
  const markers = ['build-ran', 'test-ran', 'quick-ran', 'delivery-ran', 'dev-ran'];
  assert.ok(markers.every(marker => !existsSync(join(setup.project, marker))));
  const verify = (...argumentsList) => JSON.parse(command(process.execPath, [
    'bin/ants.mjs', 'verify', '--target', setup.project, '--json', ...argumentsList,
  ])).results.map(check => check.name);
  assert.deepEqual(verify('--phase', 'quick'), ['quick']);
  assert.ok(existsSync(join(setup.project, 'quick-ran')));
  assert.ok(!existsSync(join(setup.project, 'test-ran')));
  assert.deepEqual(verify(), ['test', 'build']);
  assert.equal(read(setup, 'build-ran'), 'built successfully');
  assert.ok(!existsSync(join(setup.project, 'delivery-ran')));
  assert.deepEqual(verify('--phase', 'delivery'), ['delivery']);
  assert.ok(existsSync(join(setup.project, 'delivery-ran')));
  assert.ok(!existsSync(join(setup.project, 'dev-ran')));
  assert.match(read(setup, '.codex/skills/project-workflow/references/verification.md'), /DEV_COMMAND.*DEV_SERVICES.*DEV_READY/);
  assert.match(read(setup, '.codex/skills/branch-router/SKILL.md'), /TEST_BRANCH/);
});

test('interactive init suggests commands and asks about package scope only for a workspace', questionnaireTestOptions, context => {
  const setup = fixture(context);
  writeFileSync(join(setup.project, 'package.json'), JSON.stringify({
    packageManager: 'pnpm@9.0.0', workspaces: ['packages/*'],
    scripts: { build: 'build', test: 'test', lint: 'lint', 'test:quick': 'quick' },
  }));
  mkdirSync(join(setup.project, '.github/workflows'), { recursive: true });
  writeFileSync(join(setup.project, '.github/workflows/maintenance.yml'), 'on: workflow_dispatch\n');
  const answers = [...Array(14).fill(''), ':skip', 'Run pnpm --filter <package> test'];
  const result = answerQuestionnaire(setup, answerLines(answers));
  assert.equal(result.status, 0, result.error ?? result.stdout + result.stderr);
  assert.match(result.stdout, /Build command .*\[pnpm run build\]/);
  assert.match(result.stdout, /Quick check after an edit .*\[pnpm run test:quick\]/);
  assert.match(result.stdout, /how to target the changed package/);
  assert.doesNotMatch(result.stdout, /How to tell the project is ready|Acceptance check command|Branches requiring a PR|Performance metric/);
  const environment = read(setup, `${kit}/kit.env`);
  assert.match(environment, /BUILD_COMMAND='pnpm run build'/);
  assert.match(environment, /PACKAGE_CHECK_SCOPE='Run pnpm --filter <package> test'/);
});

test('interactive init finds CI, end-to-end and benchmark signals independently of package scope', questionnaireTestOptions, context => {
  const setup = fixture(context);
  writeFileSync(join(setup.project, 'package.json'), JSON.stringify({
    packageManager: 'npm@10.0.0', scripts: { 'test:e2e': 'run e2e', benchmark: 'run benchmark' },
  }));
  mkdirSync(join(setup.project, '.github/workflows'), { recursive: true });
  writeFileSync(join(setup.project, '.github/workflows/check.yml'), 'name: Checks\non: [pull_request]\n');
  const git = (...argumentsList) => command('git', ['-C', setup.project, ...argumentsList]);
  git('-c', 'user.name=Workflow Test', '-c', 'user.email=workflow@example.invalid',
    '-c', 'core.hooksPath=/dev/null', 'commit', '--allow-empty', '-qm', 'Initialize fixture');
  git('branch', 'develop');
  git('branch', 'qa');
  const answers = [
    ...Array(15).fill(''), '', 'Search returns the fixture result', 'qa requires a PR and CI Checks',
    'Search response under 200 ms via npm run benchmark',
  ];
  const result = answerQuestionnaire(setup, answerLines(answers));
  assert.equal(result.status, 0, result.error ?? result.stdout + result.stderr);
  assert.match(result.stdout, /Permanent development branch .*\[develop\]/);
  assert.match(result.stdout, /Permanent test branch .*\[qa\]/);
  assert.match(result.stdout, /Acceptance check command .*\[npm run test:e2e\]/);
  assert.match(result.stdout, /Branches requiring a PR and CI checks required before merge/);
  assert.match(result.stdout, /Performance metric, .*\[npm run benchmark\]/);
  assert.doesNotMatch(result.stdout, /how to target the changed package/);
  const environment = read(setup, `${kit}/kit.env`);
  assert.match(environment, /DEVELOPMENT_BRANCH='develop'/);
  assert.match(environment, /TEST_BRANCH='qa'/);
  assert.match(environment, /ACCEPTANCE_COMMAND='npm run test:e2e'/);
  assert.match(environment, /ACCEPTANCE_PROCEDURE='Search returns the fixture result'/);
  assert.match(environment, /BRANCH_DELIVERY_RULES='qa requires a PR and CI Checks'/);
  assert.match(environment, /PERFORMANCE_CHECK='Search response under 200 ms via npm run benchmark'/);
});

test('interactive init records an explicitly selected custom branch policy', questionnaireTestOptions, context => {
  const setup = fixture(context);
  const localPolicy = 'Work from integration and promote through qa.\n';
  writeFileSync(join(setup.project, 'fixture-branch-policy.md'), localPolicy);
  const answers = ['', '', '', 'custom', 'fixture-branch-policy.md', 'develop', 'integration', 'qa', '', ...Array(6).fill('')];
  const result = answerQuestionnaire(setup, answerLines(answers));
  assert.equal(result.status, 0, result.error ?? result.stdout + result.stderr);
  assert.match(result.stdout, /Path to your branch policy file/);
  assert.doesNotMatch(result.stdout, /Work branch prefix/);
  assert.equal(read(setup, `${kit}/branch-policy.md`), localPolicy);
  assert.match(read(setup, `${kit}/kit.env`), /INTEGRATION_BRANCH='integration'/);
});

test('noninteractive init reads existing config and delivery falls back to standard checks', context => {
  const setup = fixture(context, 'TEST_COMMAND=true\nDEVELOPMENT_BRANCH=custom/development\nDEV_COMMAND=exit 99\n');
  const output = install(setup);
  assert.doesNotMatch(output, /Quick check after an edit|Local start command/);
  const environment = read(setup, `${kit}/kit.env`);
  assert.match(environment, /DEVELOPMENT_BRANCH='custom\/development'/);
  assert.match(environment, /DEV_COMMAND='exit 99'/);
  const delivery = command(process.execPath, ['bin/ants.mjs', 'verify', '--target', setup.project, '--phase', 'delivery', '--json']);
  assert.deepEqual(JSON.parse(delivery).results.map(check => check.name), ['test']);
});

test('interactive init cancellation and dry-run preserve the project', questionnaireTestOptions, context => {
  const setup = fixture(context);
  const before = snapshot(setup.project);
  const excluded = read(setup, '.git/info/exclude');
  const cancelled = answerQuestionnaire(setup, '\n\x04');
  assert.equal(cancelled.status, 1, cancelled.error ?? cancelled.stdout + cancelled.stderr);
  assert.match(cancelled.stdout, /Aborted; no files were written/);
  const preview = answerQuestionnaire(setup, answerLines(Array(15).fill('')), true);
  assert.equal(preview.status, 0, preview.error ?? preview.stdout + preview.stderr);
  assert.match(preview.stdout, /Quick check after an edit/);
  assert.deepEqual(snapshot(setup.project), before);
  assert.deepEqual(snapshot(setup.user), {});
  assert.equal(read(setup, '.git/info/exclude'), excluded);
});

test('core branch preflight and Git hook use the configured flat branch policy', context => {
  const setup = fixture(context, 'DEFAULT_BRANCH=integration\nFEATURE_BRANCH_PREFIX=work/\n');
  const git = (argumentsList, expectedSuccess = true) =>
    command('git', ['-C', setup.project, ...argumentsList], expectedSuccess);
  git(['symbolic-ref', 'HEAD', 'refs/heads/integration']);
  git(['config', 'user.name', 'Workflow Test']);
  git(['config', 'user.email', 'workflow@example.invalid']);
  git(['config', 'core.hooksPath', join(setup.root, 'disabled-hooks')]);
  git(['commit', '--allow-empty', '-qm', 'Initial commit']);
  git(['branch', 'main', 'HEAD']);
  git(['branch', 'master', 'HEAD']);
  git(['tag', 'integration']);

  install(setup, ['--modules', 'reporting']);
  assert.ok(state(setup).modules.every(module => module.id !== 'tasks'));
  const hooksDirectory = `${kit}/scripts/git-hooks`;
  const hookPath = `./${hooksDirectory}/pre-commit`;
  for (const client of ['.claude', '.codex']) {
    const router = read(setup, `${client}/skills/branch-router/SKILL.md`);
    assert.ok(router.includes(hookPath));
    assert.match(read(setup, `${client}/skills/project-workflow/SKILL.md`), /preflight before creating or updating the task/);
    const configurationPath = client === '.claude' ? '.claude/settings.json' : '.codex/hooks.json';
    const startup = JSON.parse(read(setup, configurationPath)).hooks.SessionStart[0].hooks[0];
    const result = spawnSync('bash', ['-c', startup.command], {
      cwd: setup.project, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: setup.project },
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Workflow context for branch integration/);
    assert.match(result.stdout, /Before development writes, use branch-router/);
  }
  const taskStart = slug =>
    spawnSync('sh', [hookPath, 'task-start', slug], { cwd: setup.project, encoding: 'utf8' });

  git(['config', 'core.hooksPath', hooksDirectory]);
  const initialHead = git(['rev-parse', 'HEAD']);
  const before = snapshot(setup.project);
  assert.match(taskStart('prospection').stderr, /blocked on integration.*work\/prospection/);
  assert.equal(taskStart('prospection').status, 1);
  assert.equal(taskStart('invalid slug').status, 2);
  assert.deepEqual(snapshot(setup.project), before);
  assert.match(git(['commit', '--allow-empty', '-m', 'Blocked'], false), /Direct commit blocked on integration/);
  assert.equal(git(['rev-parse', 'HEAD']), initialHead);

  for (const allowedBranch of ['main', 'master']) {
    git(['switch', allowedBranch]);
    assert.equal(taskStart('prospection').status, 0);
    git(['commit', '--allow-empty', '-qm', 'Allowed']);
  }

  git(['switch', '--detach', 'HEAD']);
  const detachedStart = taskStart('prospection');
  assert.equal(detachedStart.status, 1);
  assert.match(detachedStart.stderr, /Cannot determine the current Git branch/);

  git(['switch', '-c', 'work/prospection']);
  assert.equal(taskStart('prospection').status, 0);
  writeFileSync(join(setup.project, 'implementation.txt'), 'feature content\n');
  git(['add', 'implementation.txt']);
  git(['commit', '-qm', 'Feature change']);
  git(['switch', 'integration']);
  git(['merge', '--no-ff', '--no-commit', 'work/prospection']);
  git(['commit', '-qm', 'Complete authorized merge']);
  assert.equal(read(setup, 'implementation.txt'), 'feature content\n');
});

test('branch preflight and Git hook leave trunk and custom policy to the project', context => {
  for (const strategy of ['trunk', 'custom']) {
    const setup = fixture(context, `DEFAULT_BRANCH=main\nBRANCH_STRATEGY=${strategy}\n`);
    if (strategy === 'custom') {
      const branchPolicyPath = join(setup.root, 'branch-policy.md');
      writeFileSync(branchPolicyPath, 'The project owns its custom policy.\n');
      writeFileSync(setup.config, `BRANCH_POLICY_FILE=${branchPolicyPath}\n`, { flag: 'a' });
    }
    const git = argumentsList => command('git', ['-C', setup.project, ...argumentsList]);
    git(['symbolic-ref', 'HEAD', 'refs/heads/main']);
    git(['config', 'user.name', 'Workflow Test']);
    git(['config', 'user.email', 'workflow@example.invalid']);
    install(setup, ['--modules', 'tasks']);
    const hooksDirectory = `${kit}/scripts/git-hooks`;
    const preflight = spawnSync('sh', [`./${hooksDirectory}/pre-commit`, 'task-start', 'prospection'],
      { cwd: setup.project, encoding: 'utf8' });
    assert.equal(preflight.status, 0, preflight.stderr);
    git(['config', 'core.hooksPath', hooksDirectory]);
    git(['commit', '--allow-empty', '-qm', 'Local policy allows the commit']);
  }
});

test('architecture is opt-in and installs its skill for both clients with a healthy doctor', context => {
  for (const profile of ['minimal', 'continuity', 'complete']) {
    const setup = fixture(context);
    install(setup, ['--profile', profile]);
    assert.equal(state(setup).modules.some(module => module.id === 'architecture'), false);
    for (const client of ['.claude', '.codex']) {
      assert.equal(existsSync(join(setup.project, client, 'skills/architecture-fitness/SKILL.md')), false);
    }
  }
  const setup = fixture(context);
  install(setup, ['--modules', 'architecture']);
  assert.deepEqual(state(setup).modules.map(module => module.id), ['architecture']);
  const source = readFileSync(join(repository, 'modules/architecture/skills/architecture-fitness/SKILL.md'), 'utf8');
  for (const client of ['.claude', '.codex']) {
    assert.equal(read(setup, `${client}/skills/architecture-fitness/SKILL.md`), source);
  }
  assert.match(command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]), /0 failure/);
});

test('workflow-retro ships only to project clients without a routing rule or hook', context => {
  const setup = fixture(context, 'INSTALL_GLOBAL_SKILLS=true\n');
  install(setup, ['--modules', 'quality']);
  const skillPath = 'skills/workflow-retro/SKILL.md';
  const source = readFileSync(join(repository, 'modules/quality', skillPath), 'utf8');
  for (const client of ['.claude', '.codex']) {
    assert.equal(read(setup, join(client, skillPath)), source);
    assert.equal(existsSync(join(setup.user, client, skillPath)), false);
    assert.doesNotMatch(read(setup, `${client}/skills/project-workflow/SKILL.md`), /workflow-retro/);
  }
  assert.deepEqual(state(setup).modules.find(module => module.id === 'quality').hooks, []);
  assert.doesNotMatch(read(setup, `${kit}/PROJECT_RULES.md`), /workflow-retro/);
});

test('bug traces route learning by verdict without new rules, hooks or composed context', context => {
  const setup = fixture(context, 'INSTALL_GLOBAL_SKILLS=true\n');
  install(setup, ['--modules', 'tasks,memory,quality,bugs']);
  const trace = rendered(readFileSync(join(repository, 'modules/bugs/skills/bug-fix-trace/SKILL.md'), 'utf8'));
  const retro = rendered(readFileSync(join(repository, 'modules/quality/skills/workflow-retro/SKILL.md'), 'utf8'));
  for (const client of ['.claude', '.codex']) {
    assert.equal(read(setup, client + '/skills/bug-fix-trace/SKILL.md'), trace);
    assert.equal(read(setup, client + '/skills/workflow-retro/SKILL.md'), retro);
  }
  const verdicts = Object.fromEntries([...trace.matchAll(/^   - `([A-Z_]+)[^`]*`: (.*(?:\n     .*)*)/gm)]
    .map(([, verdict, effect]) => [verdict, effect.replace(/\s+/g, ' ')]));
  assert.deepEqual(Object.keys(verdicts), ['PRODUCT_BUG', 'PROJECT_KNOWLEDGE_GAP', 'AGENT_NONCOMPLIANCE', 'WORKFLOW_GAP', 'INSUFFICIENT_EVIDENCE']);
  // An isolated bug is the default and stops at its trace: no memory, retrospective or rule.
  assert.match(trace, /`PRODUCT_BUG` by default/);
  assert.doesNotMatch(verdicts.PRODUCT_BUG, /memory-report|workflow-retro/);
  // Only reusable project knowledge reaches memory; only a suspected gap suggests a retrospective.
  for (const [verdict, effect] of Object.entries(verdicts)) {
    assert.equal(/memory-report/.test(effect), verdict === 'PROJECT_KNOWLEDGE_GAP', verdict);
    assert.equal(/suggest `workflow-retro`/.test(effect), verdict === 'WORKFLOW_GAP', verdict);
  }
  assert.match(verdicts.AGENT_NONCOMPLIANCE, /name the existing rule; never add or duplicate one/);
  assert.match(verdicts.WORKFLOW_GAP, /with Quality, .*linking this trace and any recurrence\. Never run it or edit a rule\. Reuse a suggestion or candidate already linked/);
  assert.match(verdicts.INSUFFICIENT_EVIDENCE, /nothing is promoted or suggested/);
  // Recurrence compares tagged root causes in bounded reads, never the whole ledger.
  assert.match(trace, /cited search for that\s+tag, reading at most 10 matching rows/);
  assert.match(trace, /not a shared symptom/);
  assert.match(trace, /Never read unrelated bug files whole/);
  assert.match(retro, /names under `\$\{TASKS_DIR\}\/refinements\/`: update a candidate\s+for the same rule instead of opening another/);
  assert.match(retro, /Never send project data to an external service or the public kit repository/);
  assert.match(retro, /Do not write files, apply the proposal, run experiments/);
  // The loop adds no hook and nothing to the always-loaded rules.
  for (const moduleId of ['bugs', 'memory', 'quality']) assert.deepEqual(state(setup).modules.find(module => module.id === moduleId).hooks, []);
  assert.doesNotMatch(read(setup, `${kit}/PROJECT_RULES.md`), /PRODUCT_BUG|WORKFLOW_GAP|workflow-retro|\[lifecycle\]/);
  assert.ok(Buffer.byteLength(trace) <= 3200, 'bug-fix-trace grew to ' + Buffer.byteLength(trace));
  assert.ok(Buffer.byteLength(retro) <= 3800, 'workflow-retro grew to ' + Buffer.byteLength(retro));
  for (const client of ['.claude', '.codex']) assert.equal(existsSync(join(setup.user, client, 'skills/bug-fix-trace')), false);
});

test('bugs without memory or quality installs a healthy trace skill whose optional routes stay conditional', context => {
  const setup = fixture(context);
  install(setup, ['--modules', 'tasks,bugs']);
  for (const client of ['.claude', '.codex']) {
    assert.match(read(setup, client + '/skills/bug-fix-trace/SKILL.md'), /with Memory, pass this trace to `memory-report`[^]*with Quality, suggest `workflow-retro`/);
    for (const absent of ['memory-report', 'workflow-retro']) assert.equal(existsSync(join(setup.project, client, 'skills', absent)), false, absent);
  }
  assert.match(command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]), /0 failure\(s\), 0 warning\(s\)/);
});

test('init defaults to minimal local skills without modifying an existing user catalogue', context => {
  const setup = fixture(context);
  writeFileSync(setup.config, `PROJECT_NAME=Default fixture\nTASKS_DIR=${tasksDirectory}\n`);
  const personal = join(setup.user, '.codex/skills/ants/SKILL.md');
  mkdirSync(resolve(personal, '..'), { recursive: true });
  writeFileSync(personal, 'Personal ANTS instructions');
  const before = snapshot(setup.user);
  install(setup);
  const initial = state(setup);
  assert.equal(initial.configuration.installGlobalSkills, false);
  assert.deepEqual(initial.modules.map(module => module.id), ['memory', 'tasks']);
  assert.equal(initial.files.some(file => file.root === 'user'), false);
  for (const client of ['.claude', '.codex']) {
    assert.equal(existsSync(join(setup.project, client, 'skills/ants/SKILL.md')), true);
  }
  assert.deepEqual(snapshot(setup.user), before);
  add(setup, ['quality']);
  assert.equal(state(setup).configuration.installGlobalSkills, false);
  assert.deepEqual(state(setup).modules.map(module => module.id), ['memory', 'tasks', 'quality']);
  assert.deepEqual(snapshot(setup.user), before);
});

test('doctor distinguishes unmanaged copies of installed skills without modifying either catalogue', context => {
  const setup = fixture(context); install(setup);
  const entry = '.codex/skills/ants/SKILL.md';
  const copies = [
    [setup.user, entry, read(setup, entry)],
    [setup.user, '.claude/skills/ants/SKILL.md', 'Private Claude instructions'],
    [setup.project, '.agents/skills/ants/SKILL.md', 'Private project instructions'],
    [setup.user, '.codex/skills/unrelated/SKILL.md', 'Unrelated skill'],
  ];
  for (const [root, path, content] of copies) {
    mkdirSync(resolve(root, path, '..'), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  const link = join(setup.user, '.agents/skills/ants/SKILL.md');
  mkdirSync(resolve(link, '..'), { recursive: true });
  symlinkSync(join(setup.project, entry), link);
  const projectBefore = snapshot(setup.project), userBefore = snapshot(setup.user);
  const output = command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]);
  assert.match(output, /Unmanaged skill copy: user:\.codex\/skills\/ants\/SKILL\.md \(matching SKILL\.md/);
  assert.match(output, /Unmanaged skill copy: user:\.claude\/skills\/ants\/SKILL\.md \(different SKILL\.md/);
  assert.match(output, /Unmanaged skill copy: project:\.agents\/skills\/ants\/SKILL\.md \(different SKILL\.md/);
  assert.match(output, /Unverified skill copy: user:\.agents\/skills\/ants\/SKILL\.md/);
  assert.doesNotMatch(output, /Private Claude instructions|Private project instructions|unrelated/);
  assert.match(output, /0 failure\(s\), 4 warning\(s\)/);
  assert.deepEqual(snapshot(setup.project), projectBefore);
  assert.deepEqual(snapshot(setup.user), userBefore);
});

test('explicit global exports remain managed and divergent content is rejected', context => {
  const setup = fixture(context, 'INSTALL_GLOBAL_SKILLS=true\n');
  install(setup);
  const initial = state(setup);
  assert.equal(initial.configuration.installGlobalSkills, true);
  for (const client of ['.claude', '.codex']) {
    const path = `${client}/skills/ants/SKILL.md`;
    assert.equal(readFileSync(join(setup.user, path), 'utf8'), read(setup, path));
  }
  assert.match(command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]), /0 failure\(s\), 0 warning\(s\)/);
  const path = join(setup.user, '.claude/skills/ants/SKILL.md');
  writeFileSync(path, 'Divergent managed export');
  const projectBefore = snapshot(setup.project), userBefore = snapshot(setup.user);
  assert.match(add(setup, ['quality'], false), /Managed file changed: user:\.claude\/skills\/ants\/SKILL\.md/);
  assert.deepEqual(snapshot(setup.project), projectBefore);
  assert.deepEqual(snapshot(setup.user), userBefore);
});

test('minimal: selected capabilities only, project context preserved, dry run non-mutating and doctor healthy', context => {
  const setup = fixture(context);
  writeFileSync(join(setup.project, 'CLAUDE.md'), '# Local rules\n');
  writeFileSync(join(setup.project, 'AGENTS.md'), '# Agent rules\n');
  const before = snapshot(setup.project);
  assert.match(install(setup, ['--dry-run']), /DRY RUN/);
  assert.deepEqual(snapshot(setup.project), before);
  install(setup);
  assert.deepEqual(state(setup).modules.map(module => module.id), ['memory', 'tasks']);
  for (const absent of ['planning notes/tasks/reports', 'planning notes/tasks/bugs', 'planning notes/tasks/handoff', `${kit}/scripts/weekly-report-status.sh`, '.claude/skills/review-gate']) assert.equal(existsSync(join(setup.project, absent)), false, absent);
  assert.doesNotMatch(read(setup, `${kit}/PROJECT_RULES.md`), /weekly-report|review-gate|context-relay/);
  const sourceWriteTask = rendered(readFileSync(join(repository, 'modules/tasks/skills/write-task/SKILL.md'), 'utf8'));
  const installedWriteTask = read(setup, '.claude/skills/write-task/SKILL.md');
  assert.equal(installedWriteTask, sourceWriteTask);
  assert.equal(read(setup, '.codex/skills/write-task/SKILL.md'), sourceWriteTask);
  assert.match(installedWriteTask, /\[templates\.md\]\(references\/templates\.md\)/);
  const installedTemplates = read(setup, '.claude/skills/write-task/references/templates.md');
  assert.equal(installedTemplates, rendered(readFileSync(join(repository, 'modules/tasks/skills/write-task/references/templates.md'), 'utf8')));
  assert.match(installedTemplates, /for every remaining step/);
  assert.match(installedTemplates, /tested code state/);
  const evidence = read(setup, '.codex/skills/project-workflow/references/verification.md');
  assert.match(evidence, /missing, skipped, failed or stale required check blocks closure/);
  assert.match(evidence, /A public contract must have evidence from its consumer/);
  assert.match(evidence, /commit or HEAD with relevant local/);
  assert.equal(existsSync(join(setup.project, '.agents')), false);
  assert.match(read(setup, 'CLAUDE.md'), /^# Local rules/);
  assert.match(read(setup, 'AGENTS.md'), /^# Agent rules/);
  assert.match(command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]), /0 failure/);
  assert.doesNotMatch(command('bash', [join(setup.project, kit, 'hooks/show-handoff.sh')]), /Reporting/);
  assert.match(install(setup, [], false), /already installed/);
});

for (const [profile, selection, modules] of [
  ['minimal', ['--profile', 'minimal'], ['memory', 'tasks']],
  ['continuity', ['--profile', 'continuity'], ['memory', 'tasks', 'continuity']],
  ['quality and bugs', ['--modules', 'tasks,memory,quality,bugs'], ['memory', 'tasks', 'quality', 'bugs']],
]) test(`project workflow distribution: ${profile}, local policy preserved and optional skills match inventory`, context => {
  const setup = fixture(context);
  const policyPath = join(setup.project, 'local-branch-policy.md');
  const policy = 'Workflow changes stay on the current branch; application changes require a feature branch.\n';
  const guidance = '# Local project\n\nRead [local policy](local-branch-policy.md) before planning or editing.\n';
  writeFileSync(policyPath, policy);
  writeFileSync(join(setup.project, 'AGENTS.md'), guidance);
  writeFileSync(join(setup.project, 'CLAUDE.md'), guidance);
  writeFileSync(setup.config, readFileSync(setup.config, 'utf8') + `BRANCH_STRATEGY=custom\nBRANCH_POLICY_FILE=${policyPath}\n`);
  install(setup, selection);
  const inventory = state(setup);
  assert.deepEqual(new Set(inventory.modules.map(module => module.id)), new Set(modules));
  const source = generatedWorkflow(modules);
  const withQuality = modules.includes('quality');
  const moduleSkills = new Map(officialModules.flatMap(moduleId =>
    JSON.parse(readFileSync(join(repository, 'modules', moduleId, 'module.json'))).skills.map(skill => [skill.name, moduleId])));
  for (const client of ['.claude', '.codex']) {
    const skillPath = join(client, 'skills/project-workflow/SKILL.md');
    assert.equal(read(setup, skillPath), source);
    assert.match(source, /\[route\]\(references\/routes\.md\) before acting/);
    const routes = read(setup, client + '/skills/project-workflow/references/routes.md');
    assert.match(routes, /Without Knowledge, explicitly report\s+"Knowledge is not installed"/);
    assert.match(routes, /Do not\s+create a task, memory entry, alternate index\/annex/);
    assert.match(routes, /\| Pull request \|[^\n]*verification\.md[^\n]*before opening/);
    assert.match(routes, /\| Merge \|[^\n]*verification\.md[^\n]*before merging/);
    assert.equal(/\| Merge \|[^\n]*`review-gate` approval[^\n]*`merge-integrity` immediately/.test(routes), withQuality);
    for (const link of routes.matchAll(/\]\(([^)]+\.md)\)/g)) {
      assert.ok(existsSync(resolve(setup.project, client, 'skills/project-workflow/references', link[1])));
    }
    // Generated for this inventory: a module skill is named exactly when its module is installed.
    for (const file of ['SKILL.md', 'references/routes.md', 'references/before-writing.md', 'references/verification.md']) {
      const text = read(setup, `${client}/skills/project-workflow/${file}`);
      assert.equal(text, generatedWorkflow(modules, file));
      assert.doesNotMatch(text, /\{\{|With (Quality|Tasks|Bugs|Continuity|Learning|Exploration)|when Quality is installed/, file);
      for (const [, name] of text.matchAll(/`([a-z][a-z0-9-]*)`/g)) {
        if (moduleSkills.has(name)) assert.ok(modules.includes(moduleSkills.get(name)), `${client}/${file} names ${name}`);
      }
    }
    assert.match(source, /isolated edit[^]*without rewriting the plan/);
    assert.match(source, /Use `ants` for meaningful work[^\n]*Task placement and `write-task` only to create or restructure a task/);
    assert.match(source, /pause affected edits[^]*contract delta/);
    assert.doesNotMatch(source, /Always apply `next-change` then `reuse`/);
    assert.equal(/`next-change` for a structural choice[^]*`reuse` when compatible code or test evidence is missing or the owner changes/.test(source), withQuality);
    assert.equal(/`done-check` for task closure or a changed scope or verification verdict after technical checks pass/.test(source), withQuality);
    assert.match(source, /A failed or unverified required check blocks closure/);
    assert.equal(/`validate-task` when behavior, an external contract within a single layer, ownership or multiple layers need clarification or a confirmed contract changes/.test(source), withQuality);
    assert.equal(/\[design gates\]\(references\/before-writing\.md\)/.test(source), withQuality);
    if (withQuality) {
      assert.ok(source.indexOf('before drafting or editing only for applicable triggers') < source.indexOf('`write-task` only to create'));
      assert.match(read(setup, `${client}/skills/project-workflow/references/before-writing.md`), /`tdd` for requested or locally required test-first development/);
    }
    assert.equal(/`bug-triage` before diagnosis and `bug-fix-trace`/.test(routes), modules.includes('bugs'));
    assert.match(routes, /\| Bug \|[^\n]*authorized probes and fixes; repeated probes follow `ants` bounded investigation\. \|/);
    assert.equal(/`project-handoff` before ending unfinished work/.test(read(setup, client + '/skills/project-workflow/references/verification.md')), modules.includes('continuity'));
    assert.match(source, /If the task specifies all applicable checks, run them directly\.\s+When checks need selecting or reconciling, use \[verification\]\(references\/verification\.md\)/);
    for (const reference of source.matchAll(/\]\(([^)]+\.md)\)/g)) {
      assert.equal(existsSync(resolve(setup.project, client, 'skills/project-workflow', reference[1])), true, reference[1]);
    }
    for (const moduleId of ['tasks', 'continuity', 'quality', 'bugs']) {
      const manifest = JSON.parse(readFileSync(join(repository, 'modules', moduleId, 'module.json')));
      for (const skill of manifest.skills) {
        const mirror = join(client, 'skills', skill.name, 'SKILL.md');
        assert.equal(existsSync(join(setup.project, mirror)), modules.includes(moduleId), mirror);
        // Verify the single source in docs/workflow-context.md#manual-guidance-contract independently of client selection.
        if (modules.includes(moduleId)) {
          const sourcePath = join(repository, 'modules', moduleId, skill.source, 'SKILL.md');
          assert.equal(read(setup, mirror), rendered(readFileSync(sourcePath, 'utf8')), mirror);
        }
      }
    }
  }
  const rules = read(setup, kit + '/PROJECT_RULES.md');
  assert.match(rules, /Use `write-task` only to create or restructure a task/);
  const preparation = ['project-workflow', 'branch-router', 'ants'];
  const ants = read(setup, '.codex/skills/ants/SKILL.md');
  assert.match(ants, /\[bounded investigation\]\(references\/bounded-investigation\.md\)/);
  const bounded = read(setup, '.codex/skills/ants/references/bounded-investigation.md');
  for (const cause of ['technical blocker', 'user decision required', 'strategies exhausted']) {
    assert.ok(bounded.includes('`' + cause + '`'), cause);
  }
  assert.match(bounded, /conversation length\s+never consumes it/);
  assert.match(bounded, /grants no authorization and is not a checkpoint/);
  assert.match(bounded, /not retried without new evidence/);
  if (modules.includes('quality')) {
    assert.doesNotMatch(read(setup, '.codex/skills/reuse/SKILL.md'), /^context: fork/m);
    assert.match(read(setup, '.codex/skills/validate-task/SKILL.md'), /single file can change an external contract/);
    assert.match(read(setup, '.codex/skills/validate-task/SKILL.md'), /Reuse an already confirmed contract without repeated confirmation/);
    assert.match(read(setup, '.codex/skills/reuse/SKILL.md'), /Reuse current search evidence/);
    assert.doesNotMatch(read(setup, '.codex/skills/consistency-check/SKILL.md'), /^(?:context: fork|agent:)/m);
    assert.doesNotMatch(read(setup, '.codex/skills/replace-not-add/SKILL.md'), /^model:/m);
    assert.match(read(setup, '.codex/skills/done-check/SKILL.md'), /A failed or unverified required check blocks completion/);
    assert.match(read(setup, '.codex/skills/type-honesty/SKILL.md'), /Validate untrusted input before narrowing it/);
    assert.match(read(setup, '.codex/skills/failure-containment/SKILL.md'), /other consumers continue/);
    assert.match(rules, /ants verify --summary/);
  }
  // Scoped edit with known reuse and contract evidence. Conditional skill bodies are not required.
  // One client, one read per file. This measures distributed text, not model tokens.
  const bytes = Buffer.byteLength(rules) + preparation.reduce((total, skill) =>
    total + Buffer.byteLength(read(setup, '.codex/skills/' + skill + '/SKILL.md')), 0);
  assert.ok(bytes <= (modules.includes('quality') ? 13500 : 12000), profile + ' preparation grew to ' + bytes);
  context.diagnostic(profile + ' scoped preparation (bytes): ' + bytes);
  assert.equal(read(setup, 'local-branch-policy.md'), policy);
  assert.equal(read(setup, `${kit}/branch-policy.md`), policy);
  assert.ok(read(setup, 'AGENTS.md').startsWith(guidance));
  assert.ok(read(setup, 'CLAUDE.md').startsWith(guidance));
  assert.match(command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]), /0 failure/);
});

test('doctor and update accept permission bits Git does not track, but not a changed executable bit', context => {
  const setup = updateFixture(context, ['--profile', 'minimal']);
  const doctor = healthy => command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')], healthy);
  const rules = join(setup.project, kit, 'PROJECT_RULES.md');
  const skill = join(setup.project, '.claude/skills/project-workflow/SKILL.md');
  chmodSync(rules, 0o664);
  chmodSync(skill, 0o600);
  assert.match(doctor(true), /0 failure\(s\)/);
  const { plan } = preview(setup);
  const previousSkill = readFileSync(skill, 'utf8');
  command(process.execPath, [join(setup.source, 'bin/ants.mjs'), 'update', '--target', setup.project, '--expect-plan', plan]);
  assert.notEqual(readFileSync(skill, 'utf8'), previousSkill);
  assert.equal(lstatSync(skill).mode & 0o777, 0o600);
  assert.equal(lstatSync(rules).mode & 0o777, 0o664);
  assert.match(doctor(true), /0 failure\(s\)/);
  chmodSync(rules, 0o755);
  assert.match(doctor(false), /Managed file changed: project:planning notes\/tasks\/\.workflow\/PROJECT_RULES\.md/);
  assert.match(update(setup, ['--dry-run'], false), /Managed file changed/);
});

test('doctor warns, without failing, on oversized editable themes and indexes', context => {
  const setup = fixture(context);
  install(setup, ['--modules', 'tasks,memory,bugs']);
  const tasks = join(setup.project, 'planning notes/tasks');
  const oversizedIndexes = ['DECISIONS.md', 'todo/README.md', 'todo/dev-example/README.md'];
  const oversizedAnnexes = ['memory/networking.md', 'decisions/storage.md', 'bugs/parser.md', 'todo/dev-example/01-long-task.md'];
  for (const path of [...oversizedIndexes, ...oversizedAnnexes]) mkdirSync(join(tasks, path, '..'), { recursive: true });
  for (const path of oversizedIndexes) writeFileSync(join(tasks, path), 'x'.repeat(8193));
  for (const path of oversizedAnnexes) writeFileSync(join(tasks, path), 'x'.repeat(16385));
  writeFileSync(join(tasks, 'todo/dev-example/02-at-budget.md'), 'x'.repeat(16384));
  const output = command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]);
  for (const path of [...oversizedIndexes, ...oversizedAnnexes]) {
    assert.ok(output.includes(`warn  Size limit exceeded: planning notes/tasks/${path}`), output);
  }
  assert.doesNotMatch(output, /02-at-budget\.md/);
  assert.match(output, /0 failure\(s\), 7 warning\(s\)/);
});

test('document pattern: doc-pattern skill mirrored, mandatory clause composed, routing enforced', context => {
  const setup = fixture(context);
  install(setup, ['--modules', 'tasks,memory,bugs']);
  const source = rendered(readFileSync(join(repository, 'core/skills/doc-pattern/SKILL.md'), 'utf8'));
  for (const client of ['.claude', '.codex']) {
    assert.equal(read(setup, join(client, 'skills/doc-pattern/SKILL.md')), source);
    for (const reference of source.matchAll(/\]\(([^)]+\.md)\)/g)) {
      assert.equal(existsSync(resolve(setup.project, client, 'skills/doc-pattern', reference[1])), true, reference[1]);
    }
  }
  const rules = read(setup, `${kit}/PROJECT_RULES.md`);
  assert.match(rules, /Mandatory writing pattern: every document written under `planning notes\/tasks`/);
  assert.match(rules, /Use `doc-pattern` before creating, growing or splitting such a file/);
  assert.match(read(setup, `${kit}/components.tsv`), /^doc-pattern\tproject-template/m);
  // Every module that stores documents states the obligation in its composed rules.
  for (const fragment of [/Task indexes and task files follow `doc-pattern`/, /apply `doc-pattern` to both/,
    /`doc-pattern` governs these indexes and their themes/]) assert.match(rules, fragment);
  assert.match(command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]), /0 failure\(s\), 0 warning\(s\)/);
});

test('doctor warns on an index row carrying content instead of a route to its annex', context => {
  const setup = fixture(context);
  install(setup, ['--modules', 'tasks,memory,bugs']);
  const tasks = join(setup.project, 'planning notes/tasks');
  mkdirSync(join(tasks, 'memory'));
  writeFileSync(join(tasks, 'memory/transport.md'), '# Transport\n');
  writeFileSync(join(tasks, 'PROJECT_MEMORY.md'), [
    '# Project Memory — lazy index', '', '| Theme | Read when | Memory |', '|---|---|---|',
    '| Transport | reconnect | [transport.md](memory/transport.md) |',
    '| Parsing | malformed frames | The parser rejects empty frames before validation. |', '',
  ].join('\n'));
  const output = command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]);
  assert.match(output, /warn  Index row without annex link in planning notes\/tasks\/PROJECT_MEMORY.md: line 6/);
  assert.match(output, /0 failure\(s\), 1 warning\(s\)/);
});

test('doctor warns, without failing, on index links to missing files', context => {
  const setup = fixture(context);
  install(setup, ['--modules', 'tasks,memory,bugs']);
  const tasks = join(setup.project, 'planning notes/tasks');
  mkdirSync(join(tasks, 'memory')); mkdirSync(join(tasks, 'todo/dev-example'), { recursive: true });
  writeFileSync(join(tasks, 'memory/present.md'), '# Present\n');
  writeFileSync(join(tasks, 'PROJECT_MEMORY.md'), '| [present](memory/present.md) | [gone](memory/gone.md#rules) | [site](https://example.com) | [top](#themes) |\n');
  writeFileSync(join(tasks, 'todo/dev-example/README.md'), '- [step](01-step.md)\n- [memory](<../../memory/present.md>)\n');
  const output = command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]);
  assert.match(output, /warn  Broken link in planning notes\/tasks\/PROJECT_MEMORY.md: memory\/gone.md/);
  assert.match(output, /warn  Broken link in planning notes\/tasks\/todo\/dev-example\/README.md: 01-step.md/);
  assert.match(output, /0 failure\(s\), 2 warning\(s\)/);
});

test('knowledge: indexes installed editable, preserved on repeat add, themes and links warn', context => {
  const setup = fixture(context); install(setup);
  add(setup, ['--modules', 'knowledge']);
  const tasks = join(setup.project, 'planning notes/tasks');
  assert.match(read(setup, 'planning notes/tasks/APP.md'), /\| Flow \| File \| When to read/);
  assert.match(read(setup, 'planning notes/tasks/DOC.md'), /grep -ril '<symbol>' planning notes\/tasks\/doc/);
  assert.match(read(setup, `${kit}/PROJECT_RULES.md`), /<!-- module:knowledge\/main -->\nFor code paths start at `\$\{TASKS_DIR\}\/APP.md`/);
  assert.doesNotMatch(read(setup, 'CLAUDE.md'), /APP\.md/);
  const knowledgeRules = read(setup, `${kit}/PROJECT_RULES.md`);
  assert.match(knowledgeRules, /Do not copy or paraphrase\s+existing sections into an ANTS annex/);
  assert.match(knowledgeRules, /If CLAUDE\.md is absent or contains only the installer's unfilled scaffold/);
  assert.match(command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]), /0 failure\(s\), 0 warning\(s\)/);
  mkdirSync(join(tasks, 'doc/app'), { recursive: true });
  writeFileSync(join(tasks, 'doc/app/login.md'), 'x'.repeat(16385));
  writeFileSync(join(tasks, 'APP.md'), '| Login | [login.md](doc/app/login.md) | `signIn` |\n| Cart | [cart.md](doc/app/cart.md) | `addItem` |\n');
  const edited = snapshot(setup.project);
  add(setup, ['--modules', 'knowledge']);
  assert.deepEqual(snapshot(setup.project), edited);
  const output = command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]);
  assert.match(output, /warn  Size limit exceeded: planning notes\/tasks\/doc\/app\/login.md/);
  assert.match(output, /warn  Broken link in planning notes\/tasks\/APP.md: doc\/app\/cart.md/);
  assert.match(output, /0 failure\(s\), 2 warning\(s\)/);
});

test('external module: added after install, settings, dependencies, mirrors, editable notes and exact repeat', context => {
  const setup = fixture(context); install(setup);
  const source = join(repository, 'examples/modules/project-notes');
  const before = snapshot(setup.project);
  const argumentsList = ['--module', source, '--set', 'project-notes.title=Notes personnelles'];
  add(setup, [...argumentsList, '--dry-run']);
  assert.deepEqual(snapshot(setup.project), before);
  add(setup, argumentsList);
  assert.match(read(setup, 'planning notes/tasks/notes/README.md'), /Notes personnelles/);
  assert.equal(read(setup, '.claude/skills/project-notes/SKILL.md'), read(setup, '.codex/skills/project-notes/SKILL.md'));
  assert.match(read(setup, '.claude/skills/project-workflow/references/verification.md'), /^- `project-notes` only for a note the user requested\.$/m);
  for (const [path, value] of Object.entries(before)) {
    if (![`${kit}/PROJECT_RULES.md`, `${kit}/components.tsv`, `${kit}/kit.json`, '.claude/skills/project-workflow/references/verification.md',
      '.codex/skills/project-workflow/references/verification.md'].includes(path)) assert.equal(snapshot(setup.project)[path], value, path);
  }
  writeFileSync(join(setup.project, 'planning notes/tasks/notes/README.md'), '# User notes\nKeep these.\n');
  const installed = snapshot(setup.project);
  add(setup, ['--module', source]);
  assert.deepEqual(snapshot(setup.project), installed);
  assert.match(command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]), /0 failure/);
});

test('complete profile, conditional reporting integration, reporting add and branch pointers', context => {
  const setup = fixture(context); install(setup, ['--profile', 'continuity']);
  assert.doesNotMatch(read(setup, `${kit}/PROJECT_RULES.md`), /weekly-report/);
  assert.doesNotMatch(read(setup, '.claude/skills/project-handoff/SKILL.md'), /weekly-report/);
  add(setup, ['--modules', 'reporting']);
  assert.match(read(setup, `${kit}/PROJECT_RULES.md`), /module:reporting\/handoff/);
  command('git', ['-C', setup.project, 'switch', '-q', '-c', 'dev/example']);
  for (const [path, content] of [['todo/dev-example/README.md', '# Tasks'], ['memory/dev-example.md', '# Memory'], ['handoff/dev-example.md', '# Handoff']]) {
    const absolute = join(setup.project, 'planning notes/tasks', path);
    mkdirSync(resolve(absolute, '..'), { recursive: true }); writeFileSync(absolute, content);
  }
  const output = command('bash', [join(setup.project, kit, 'hooks/show-handoff.sh')]);
  assert.match(output, /todo\/dev-example\/README.md/); assert.match(output, /memory\/dev-example.md/); assert.match(output, /handoff\/dev-example.md/); assert.match(output, /Reporting/);
  add(setup, ['--modules', officialModules.join(',')]);
  assert.equal(state(setup).modules.length, 9);
  assert.match(command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]), /0 failure/);
});

test('continuity: handoff instructions are installed and session start selects only the recent current branch', context => {
  const setup = fixture(context); install(setup, ['--profile', 'continuity']);
  const handoffSkill = read(setup, '.claude/skills/project-handoff/SKILL.md');
  assert.equal(read(setup, '.codex/skills/project-handoff/SKILL.md'), handoffSkill);
  assert.match(handoffSkill, /handoff\/<safe-branch>\.md/);
  assert.match(handoffSkill, /Resolve the current branch with `branch-router`/);
  assert.match(handoffSkill, /link to its resume section/);
  const antsSkill = read(setup, '.codex/skills/ants/SKILL.md');
  assert.match(antsSkill, /one compact `## Resume` section/);
  assert.match(antsSkill, /references\/resume.md/);
  const resume = read(setup, '.codex/skills/ants/references/resume.md');
  assert.equal(read(setup, '.claude/skills/ants/references/resume.md'), resume);
  assert.match(resume, /supersedes an older instruction/);
  assert.match(resume, /inspect its actual state before repeating it/);
  assert.match(resume, /do not infer success from an interrupted/);
  const relaySkill = read(setup, '.codex/skills/context-relay/SKILL.md');
  assert.match(relaySkill, /If context capacity prevents/);
  assert.doesNotMatch(relaySkill, /20%|30 exchanges|15 files/);
  assert.match(read(setup, `${kit}/PROJECT_RULES.md`), /Before ending unfinished work, use `project-handoff` when a pointer helps/);
  assert.match(read(setup, '.claude/skills/project-workflow/references/verification.md'), /`project-handoff` before ending unfinished work/);
  command('git', ['-C', setup.project, 'switch', '-q', '-c', 'dev/first']);
  const handoffDirectory = join(setup.project, state(setup).configuration.tasksDirectory, 'handoff');
  mkdirSync(handoffDirectory, { recursive: true });
  const firstHandoff = join(handoffDirectory, 'dev-first.md');
  const secondHandoff = join(handoffDirectory, 'dev-second.md');
  writeFileSync(firstHandoff, '# First branch handoff\n');
  writeFileSync(secondHandoff, '# Second branch handoff\n');
  const hook = join(setup.project, kit, 'hooks/show-handoff.sh');
  const firstOutput = command('bash', [hook]);
  assert.match(firstOutput, /handoff\/dev-first\.md/);
  assert.doesNotMatch(firstOutput, /handoff\/dev-second\.md/);
  command('git', ['-C', setup.project, 'switch', '-q', '-c', 'dev/second']);
  const secondOutput = command('bash', [hook]);
  assert.match(secondOutput, /handoff\/dev-second\.md/);
  assert.doesNotMatch(secondOutput, /handoff\/dev-first\.md/);
  const staleDate = new Date(Date.now() - 15 * 86400000);
  utimesSync(secondHandoff, staleDate, staleDate);
  assert.doesNotMatch(command('bash', [hook]), /handoff\/dev-second\.md/);
  assert.equal(readFileSync(firstHandoff, 'utf8'), '# First branch handoff\n');
  assert.equal(readFileSync(secondHandoff, 'utf8'), '# Second branch handoff\n');
});

test('discovery never activates a module; conditional rules activate when companion is added', context => {
  const setup = fixture(context);
  const source = makeModule(setup, 'external-note', { rules: [{ id: 'conditional', source: 'rule.md', point: 'task-validation', when: ['companion'] }] });
  writeFileSync(join(source, 'rule.md'), 'Conditional external contribution.\n');
  makeModule(setup, 'companion');
  install(setup, ['--catalog', join(setup.root, 'catalog')]);
  assert.equal(existsSync(join(setup.project, '.claude/skills/external-note')), false);
  add(setup, ['--module', source]);
  assert.doesNotMatch(read(setup, `${kit}/PROJECT_RULES.md`), /Conditional external/);
  add(setup, ['--modules', 'companion', '--catalog', join(setup.root, 'catalog')]);
  assert.match(read(setup, `${kit}/PROJECT_RULES.md`), /Conditional external/);
});

test('module hooks never execute in discovery, dry run or install; execute at session start', context => {
  const setup = fixture(context); install(setup);
  const source = makeModule(setup, 'external-hook', {
    files: [{ source: 'hook.mjs', target: '{{KIT_DIR}}/scripts/external-hook.mjs' }],
    hooks: [{ id: 'hello', point: 'session-start', runner: 'node', path: '{{KIT_DIR}}/scripts/external-hook.mjs', args: [] }],
  });
  writeFileSync(join(source, 'hook.mjs'), 'console.log("EXTERNAL_HOOK_RAN");\n');
  assert.doesNotMatch(command('bash', ['module.sh', 'list', '--catalog', join(setup.root, 'catalog')]), /EXTERNAL_HOOK_RAN/);
  assert.doesNotMatch(add(setup, ['--module', source, '--dry-run']), /EXTERNAL_HOOK_RAN/);
  assert.doesNotMatch(add(setup, ['--module', source]), /EXTERNAL_HOOK_RAN/);
  assert.match(command('bash', [join(setup.project, kit, 'hooks/show-handoff.sh')]), /EXTERNAL_HOOK_RAN/);
});

test('module dependencies accept compatible versions of the same major and refuse anything else', () => {
  const manifest = (id, version, requires) => ({ schemaVersion: 1, id, version, description: `${id} test module`, requires, skills: [] });
  const resolved = (required, available) => resolveModules(new Map([
    ['memory', { manifest: manifest('memory', available) }],
    ['project-notes', { manifest: manifest('project-notes', '1.0.0', { memory: required }) }],
  ]), ['project-notes']).map(module => `${module.id}@${module.version}`);

  for (const [required, available] of [['^1.1.0', '1.1.0'], ['^1.1.0', '1.1.1'], ['^1.1.0', '1.2.0'], ['*', '2.0.0'], ['1.1.0', '1.1.0']]) {
    assert.deepEqual(resolved(required, available), [`memory@${available}`, 'project-notes@1.0.0'], `${required} / ${available}`);
  }
  for (const [required, available] of [['^1.1.0', '1.0.9'], ['^1.1.0', '2.0.0'], ['^2.0.0', '1.9.9'], ['1.1.0', '1.1.1']]) {
    assert.throws(() => resolved(required, available), /Incompatible version/, `${required} / ${available}`);
  }
});

for (const [label, overrides, expected] of [
  ['missing dependency', { requires: { missing: '*' } }, /Missing module dependency: missing \(required by /],
  ['incompatible dependency', { requires: { memory: '99.0.0' } }, /Incompatible version/],
  ['incompatible dependency major', { requires: { memory: '^99.0.0' } }, /Incompatible version/],
  ['unsupported dependency range', { requires: { memory: '~1.1.0' } }, /Invalid dependency/],
  ['cycle', { requires: { 'invalid-module': '*' } }, /cycle/],
  ['unknown field', { surprise: true }, /Unknown manifest field/],
  ['reserved destination', { files: [{ source: 'payload.md', target: 'AGENTS.md' }] }, /Reserved target/],
  ['reserved kit file', { files: [{ source: 'payload.md', target: '{{KIT_DIR}}/kit.json' }] }, /Reserved target/],
  ['legacy script destination', { files: [{ source: 'payload.md', target: '.claude/scripts/payload.md' }] }, /outside managed destinations/],
  ['unsafe path', { files: [{ source: 'payload.md', target: '{{TASKS_DIR}}/../escape' }] }, /Unsafe path/],
  ['source escape', { files: [{ source: '../payload.md', target: '{{TASKS_DIR}}/safe.md' }] }, /Unsafe path/],
  ['failing pattern check', { checks: [{ pattern: '{{TASKS_DIR}}/notes/*.md', type: 'file' }] }, /Invalid check/],
  ['check with path and pattern', { checks: [{ path: '{{TASKS_DIR}}/a.md', pattern: '{{TASKS_DIR}}/*.md', type: 'file', level: 'warn' }] }, /Invalid check/],
  ['unknown route slot', { routes: [{ intent: 'implementation', slot: 'anywhere', skill: 'invalid-module' }] }, /Invalid route slot: implementation\.anywhere/],
  ['route to a foreign skill', { routes: [{ intent: 'audit', slot: 'review', skill: 'review-gate' }] }, /does not own: review-gate/],
  ['route trigger with a marker', { routes: [{ intent: 'audit', slot: 'review', skill: 'invalid-module', trigger: 'for {{TASKS_DIR}}' }] }, /Invalid route trigger/],
  ['duplicate route', { routes: [{ intent: 'audit', slot: 'review', skill: 'invalid-module' }, { intent: 'audit', slot: 'review', skill: 'invalid-module' }] }, /Duplicate route/],
]) test(`reject ${label} before mutation`, context => {
  const setup = fixture(context); install(setup);
  const source = makeModule(setup, 'invalid-module', overrides);
  writeFileSync(join(source, 'payload.md'), 'payload');
  const before = snapshot(setup.project);
  assert.match(add(setup, ['--module', source], false), expected);
  assert.deepEqual(snapshot(setup.project), before);
});

test('collision and changed managed file block add without touching user work', context => {
  const setup = fixture(context); install(setup);
  const source = makeModule(setup, 'collision', { files: [{ source: 'payload.md', target: '{{TASKS_DIR}}/PROJECT_MEMORY.md', editable: true }] });
  writeFileSync(join(source, 'payload.md'), 'must not replace memory');
  let before = snapshot(setup.project);
  assert.match(add(setup, ['--module', source], false), /already owned/);
  assert.deepEqual(snapshot(setup.project), before);
  writeFileSync(join(setup.project, kit, 'PROJECT_RULES.md'), '# Locally customized rules\n');
  before = snapshot(setup.project);
  assert.match(add(setup, ['--modules', 'reporting'], false), /Managed file changed/);
  assert.deepEqual(snapshot(setup.project), before);
});

test('duplicate identities, symlink sources, symlink destinations and invalid settings fail', context => {
  const setup = fixture(context); install(setup);
  const source = makeModule(setup, 'memory');
  assert.match(add(setup, ['--module', source], false), /Duplicate module identity/);
  const validSource = makeModule(setup, 'symbolic', { files: [{ source: 'link.md', target: '{{TASKS_DIR}}/link.md' }] });
  symlinkSync(join(setup.config), join(validSource, 'link.md'));
  assert.match(add(setup, ['--module', validSource], false), /Symlink refused/);
  const destinationSource = makeModule(setup, 'destination-link', { files: [{ source: 'payload.md', target: '{{TASKS_DIR}}/outside/value.md' }] });
  writeFileSync(join(destinationSource, 'payload.md'), 'payload');
  symlinkSync(setup.user, join(setup.project, 'planning notes/tasks/outside'));
  assert.match(add(setup, ['--module', destinationSource], false), /Symlink refused/);
  assert.match(add(setup, ['--module', join(repository, 'examples/modules/project-notes'), '--set', 'project-notes.unknown=value'], false), /Unknown module setting/);
});

test('version replacement and legacy inventory require explicit migration', context => {
  const setup = fixture(context); install(setup);
  const source = makeModule(setup, 'versioned'); add(setup, ['--module', source]);
  const manifest = JSON.parse(readFileSync(join(source, 'module.json'))); manifest.version = '2.0.0';
  writeFileSync(join(source, 'module.json'), JSON.stringify(manifest));
  const before = snapshot(setup.project);
  assert.match(add(setup, ['--module', source], false), /different content/);
  assert.deepEqual(snapshot(setup.project), before);
  writeFileSync(join(setup.project, '.workflow-kit.json'), '{"version":"0.1.0-dev"}');
  assert.match(add(setup, ['--modules', 'reporting'], false), /migration required/);
});

test('mid-add failure restores files, inventory, shared rules, directories and user exports', context => {
  const setup = fixture(context, 'INSTALL_GLOBAL_SKILLS=true\n'); install(setup);
  const before = snapshot(setup.project); const userBefore = snapshot(setup.user);
  for (const failurePoint of [1, 12, 'inventory']) {
  assert.throws(() => installOrAdd({ command: 'add', target: setup.project, kitRoot: repository, catalogs: [join(repository, 'modules')],
    sources: [], modules: ['quality'], settings: {}, afterWrite: count => { if (count === failurePoint || (failurePoint === 'inventory' && state(setup).modules.some(module => module.id === 'quality'))) throw new Error('Injected failure'); } }), /Injected failure/);
  assert.deepEqual(snapshot(setup.project), before); assert.deepEqual(snapshot(setup.user), userBefore);
  }
});

test('unknown selection and invalid configuration leave first install untouched', context => {
  const setup = fixture(context); const before = snapshot(setup.project);
  assert.match(install(setup, ['--modules', 'unknown'], false), /Unknown module: unknown \(not in the installed modules or available catalogs\)/);
  assert.match(install(setup, ['--profile', 'unknown'], false), /Unknown profile/);
  assert.deepEqual(snapshot(setup.project), before);
});

test('unmanaged Claude and Codex skills survive managed mirror synchronization', context => {
  const setup = fixture(context); install(setup);
  for (const client of ['.claude', '.codex']) {
    mkdirSync(join(setup.project, client, 'skills/local-only'), { recursive: true });
    writeFileSync(join(setup.project, client, 'skills/local-only/SKILL.md'), `${client} local content`);
  }
  command('bash', [join(setup.project, kit, 'scripts/sync-skills.sh')]);
  assert.equal(read(setup, '.claude/skills/local-only/SKILL.md'), '.claude local content');
  assert.equal(read(setup, '.codex/skills/local-only/SKILL.md'), '.codex local content');
  assert.match(command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]), /0 failure/);
});

test('all official modules have a unique skill owner; all profiles and independent modules install', context => {
  const { catalog } = loadCatalog([join(repository, 'modules')], []);
  const owners = new Set();
  for (const { manifest } of catalog.values()) for (const skill of manifest.skills ?? []) {
    assert.equal(owners.has(skill.name), false, skill.name); owners.add(skill.name);
  }
  const expectedSkills = [
    'ants', 'architect', 'architecture-fitness', 'bug-fix-trace', 'bug-triage', 'code-simplification',
    'consistency-check', 'context-relay', 'done-check', 'explain-simply', 'explicit-naming',
    'failure-containment', 'grill-me', 'memory-report', 'merge-integrity', 'next-change',
    'novice-lens', 'perf-gate', 'project-handoff', 'replace-not-add', 'resource-ownership',
    'reuse', 'review-gate', 'soak-readiness', 'tdd', 'teach', 'type-honesty', 'validate-task',
    'wayfinder', 'weekly-report', 'workflow-retro', 'write-task',
  ];
  assert.deepEqual([...owners].sort(), expectedSkills.sort());
  for (const moduleId of ['memory', 'tasks', 'bugs', 'reporting', 'learning', 'exploration', 'knowledge']) {
    const setup = fixture(context); install(setup, ['--modules', moduleId]);
    assert.match(command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]), /0 failure/);
  }
  const complete = fixture(context); install(complete, ['--profile', 'complete']);
  assert.equal(state(complete).modules.length, 9);
});

test('installed skills ship the files their SKILL.md links to', context => {
  const setup = fixture(context); install(setup, ['--profile', 'complete']);
  const skillsRoot = join(setup.project, '.claude/skills');
  const names = readdirSync(skillsRoot);
  assert.ok(names.includes('code-simplification') && names.includes('write-task') && names.includes('teach'), names.join(', '));
  for (const name of names) {
    // Fenced blocks are templates for user files, not links to kit content.
    const prose = readFileSync(join(skillsRoot, name, 'SKILL.md'), 'utf8').replace(/^```[\s\S]*?^```/gm, '');
    const references = [...prose.matchAll(/\]\(([^)<>:\s]+\.md)(?:#[^)]*)?\)/g)].map(match => match[1]);
    for (const reference of references) {
      assert.equal(existsSync(resolve(skillsRoot, name, reference)), true, `${name} -> ${reference}`);
    }
  }
});

test('every core and official module skill description names when to use it', () => {
  const skillDirectories = [join(repository, 'core/skills')];
  for (const moduleId of readdirSync(join(repository, 'modules'))) skillDirectories.push(join(repository, 'modules', moduleId, 'skills'));
  const missingTriggers = [];
  for (const skillDirectory of skillDirectories.filter(existsSync)) for (const skillName of readdirSync(skillDirectory)) {
    const description = readFileSync(join(skillDirectory, skillName, 'SKILL.md'), 'utf8').match(/^description:(.*)$/m)?.[1] ?? '';
    if (!/\b(Use (when|before|after|for)|Utiliser)\b/i.test(description)) missingTriggers.push(skillName);
  }
  assert.deepEqual(missingTriggers.sort(), []);
});

test('installation lock and required precommit are checked without overwriting project data', context => {
  const setup = fixture(context, 'REQUIRE_PRECOMMIT=true\n');
  const before = snapshot(setup.project);
  assert.match(install(setup, [], false), /pre-commit hook missing/);
  assert.deepEqual(snapshot(setup.project), before);
  writeFileSync(join(setup.project, '.git/hooks/pre-commit'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
  install(setup);
  mkdirSync(join(setup.project, '.workflow-install.lock'));
  assert.match(add(setup, ['--modules', 'reporting'], false), /installation is active/);
});

test('planned file versus directory collision fails during dry run', context => {
  const setup = fixture(context); install(setup);
  const source = makeModule(setup, 'path-conflict', { files: [
    { source: 'payload.md', target: '{{TASKS_DIR}}/conflict' },
    { source: 'payload.md', target: '{{TASKS_DIR}}/conflict/nested.md' },
  ] });
  writeFileSync(join(source, 'payload.md'), 'payload');
  const before = snapshot(setup.project);
  assert.match(add(setup, ['--module', source, '--dry-run'], false), /destination conflict/);
  assert.deepEqual(snapshot(setup.project), before);
});

function updateFixture(context, extra = [], configuration = '') {
  const setup = fixture(context, configuration);
  const source = join(setup.root, 'kit source');
  const sourcePaths = ['bin', 'core', 'templates', 'modules', 'module.sh', 'install.sh', 'VERSION', 'package.json'];
  mkdirSync(source);
  for (const path of sourcePaths) cpSync(join(repository, path), join(source, path), { recursive: true });
  command('git', ['-C', source, 'init', '-q']);
  command('git', ['-C', source, 'add', '.']);
  command('git', ['-C', source, '-c', 'user.name=Workflow fixture', '-c', 'user.email=fixture@example.invalid',
    '-c', 'commit.gpgsign=false', '-c', 'gc.auto=0', '-c', 'maintenance.auto=false', 'commit', '-qm', 'Fixture baseline']);
  const workflow = join(source, 'core/skills/project-workflow/SKILL.md');
  writeFileSync(workflow, '---\nname: project-workflow\ndescription: Previous fixture router.\n---\n\nPrevious fixture route.\n');
  command('bash', [join(source, 'install.sh'), '--target', setup.project, '--user-root', setup.user,
    '--non-interactive', '--config', setup.config, ...extra]);
  for (const path of sourcePaths) cpSync(join(repository, path), join(source, path), { recursive: true });
  const taskRule = join(source, 'modules/tasks/rules/main.md');
  writeFileSync(taskRule, readFileSync(taskRule, 'utf8') + '\nUpdated fixture task rule.\n');
  const antsSkill = join(source, 'modules/tasks/skills/ants/SKILL.md');
  writeFileSync(antsSkill, readFileSync(antsSkill, 'utf8') + '\nCandidate fixture ANTS guidance.\n');
  return { ...setup, source };
}

function sessionGuidance(setup, level, success = true) {
  return command(process.execPath, ['bin/ants.mjs', 'guidance', '--target', setup.project,
    ...(level === undefined ? [] : [level])], success).trim();
}

test('manual guidance rejects invalid settings before writing, including a hidden invalid project value', context => {
  const setup = fixture(context);
  const empty = snapshot(setup.root);
  for (const invalid of ['auto', 'unknown']) {
    assert.match(install(setup, ['--guidance', invalid], false), /Invalid project guidance/);
  }
  assert.match(install(setup, ['--guidance', 'auto', '--guidance', 'light'], false), /only once/);
  assert.deepEqual(snapshot(setup.root), empty);
  install(setup, ['--guidance', 'light']);
  assert.match(sessionGuidance(setup), /light \(project\)/);
  const before = snapshot(setup.root);
  assert.match(sessionGuidance(setup, 'auto', false), /Invalid session guidance/);
  assert.match(sessionGuidance(setup, '--dry-run', false), /Use guidance/);
  assert.match(add(setup, ['--modules', 'quality', '--guidance', 'guided'], false), /init-only/);
  assert.deepEqual(snapshot(setup.root), before);
  const broken = state(setup);
  broken.configuration.guidance = 'auto';
  writeFileSync(join(setup.project, kit, 'kit.json'), JSON.stringify(broken));
  const corrupted = snapshot(setup.root);
  assert.match(sessionGuidance(setup, 'standard', false), /Invalid project guidance/);
  assert.match(add(setup, ['--modules', 'quality'], false), /Invalid project guidance/);
  assert.deepEqual(snapshot(setup.root), corrupted);
});

test('manual guidance preserves the project selection across add and update without activating Quality', context => {
  const setup = updateFixture(context, ['--profile', 'minimal', '--guidance', 'guided']);
  const project = sessionGuidance(setup);
  assert.match(project, /guided \(project\)/);
  add(setup, ['--modules', 'continuity']);
  update(setup, ['--yes']);
  assert.equal(state(setup).configuration.guidance, 'guided');
  assert.equal(sessionGuidance(setup), project);
  assert.ok(read(setup, kit + '/PROJECT_RULES.md').includes(project));
  assert.ok(command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]).includes(project));
  assert.equal(existsSync(join(setup.project, '.codex/skills/reuse')), false);
  assert.doesNotMatch(read(setup, '.claude/skills/project-workflow/SKILL.md'), /`reuse`/);
});

test('manual guidance keeps one source per pilot skill across session choices and upgrades', context => {
  const setup = updateFixture(context, ['--modules', 'tasks,memory,quality']);
  const source = join(setup.source, 'modules/quality/skills/reuse/SKILL.md');
  const changed = readFileSync(source, 'utf8') + '\nFixture invariant for every level.\n';
  writeFileSync(source, changed);
  update(setup, ['--yes']);
  assert.equal(Object.hasOwn(state(setup).configuration, 'guidance'), false);
  assert.match(sessionGuidance(setup), /standard \(default\)/);
  const before = snapshot(setup.project);
  for (const level of ['light', 'standard', 'guided']) {
    assert.ok(sessionGuidance(setup, level).includes(level + ' (session)'));
    for (const client of ['.claude', '.codex']) {
      assert.equal(read(setup, client + '/skills/reuse/SKILL.md'), changed);
      for (const name of ['reuse', 'validate-task', 'done-check']) {
        const path = 'skills/' + name + '/references/method.md';
        assert.equal(read(setup, client + '/' + path), readFileSync(join(setup.source, 'modules/quality', path), 'utf8'));
      }
    }
  }
  assert.match(sessionGuidance(setup), /standard \(default\)/);
  assert.deepEqual(snapshot(setup.project), before);
  assert.match(command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]), /0 failure/);
});

function update(setup, extra = [], expectedSuccess = true) {
  return command('bash', [join(setup.source, 'module.sh'), 'update', '--target', setup.project, ...extra], expectedSuccess);
}
function preview(setup) {
  const output = update(setup, ['--dry-run']);
  const match = output.match(/^Plan: ([a-f0-9]{64})$/m);
  assert.ok(match, output);
  return { output, plan: match[1] };
}
function updateOptions(setup) {
  return { target: setup.project, kitRoot: setup.source, catalogs: [join(setup.source, 'modules')], sources: [], settings: {} };
}

for (const [profile, extra, configuration] of [
  ['minimal', ['--profile', 'minimal'], ''],
  ['continuity', ['--profile', 'continuity'], ''],
  ['quality', ['--modules', 'tasks,memory,quality'], ''],
  ['quality with exports', ['--modules', 'tasks,memory,quality'], 'INSTALL_GLOBAL_SKILLS=true\n'],
  ['knowledge', ['--modules', 'tasks,memory,knowledge'], ''],
]) test(`update ${profile}: real source and module diff, preserved local data, mirrors, doctor and idempotence`, context => {
  const setup = updateFixture(context, extra, configuration);
  const initial = state(setup);
  const guidance = read(setup, 'AGENTS.md') + '\nLocal policy: an independent review is required before merging.\n';
  writeFileSync(join(setup.project, 'AGENTS.md'), guidance);
  writeFileSync(join(setup.project, 'CLAUDE.md'), guidance);
  writeFileSync(join(setup.project, initial.configuration.tasksDirectory, 'PROJECT_MEMORY.md'), '# My edited memory\n');
  mkdirSync(join(setup.project, kit, 'local'), { recursive: true });
  writeFileSync(join(setup.project, kit, 'local/policy.md'), 'Preserve this local policy.\n');
  const localArtifacts = [
    initial.configuration.tasksDirectory + '/todo/local-effort/01-task.md',
    initial.configuration.tasksDirectory + '/handoff/dev-local.md',
  ];
  if (initial.modules.some(module => module.id === 'knowledge')) localArtifacts.push(initial.configuration.tasksDirectory + '/APP.md');
  for (const path of localArtifacts) {
    mkdirSync(resolve(setup.project, path, '..'), { recursive: true });
    writeFileSync(join(setup.project, path), 'Local user evidence: do not reset.\n');
  }
  const before = snapshot(setup.project), userBefore = snapshot(setup.user);
  const { output, plan } = preview(setup);
  assert.match(output, /Installed source: unknown/);
  assert.match(output, /Candidate source: .*"revision":"[a-f0-9]{40}".*"dirty":true/);
  assert.match(output, /DIFF project:\.claude\/skills\/project-workflow\/SKILL.md/);
  assert.match(output, /Updated fixture task rule/);
  assert.deepEqual(snapshot(setup.project), before);
  assert.deepEqual(snapshot(setup.user), userBefore);
  update(setup, ['--expect-plan', plan]);
  const after = state(setup);
  assert.deepEqual(after.selected, initial.selected);
  assert.deepEqual(after.configuration, initial.configuration);
  assert.deepEqual(new Set(after.modules.map(module => module.id)), new Set(initial.modules.map(module => module.id)));
  assert.equal(read(setup, 'AGENTS.md'), guidance);
  assert.equal(read(setup, 'CLAUDE.md'), guidance);
  for (const path of [`${kit}/kit.env`, `${kit}/branch-policy.md`, `${kit}/local/policy.md`, initial.configuration.tasksDirectory + '/PROJECT_MEMORY.md', ...localArtifacts]) {
    assert.equal(snapshot(setup.project)[path], before[path], path);
  }
  assert.equal(read(setup, '.claude/skills/project-workflow/SKILL.md'), generatedWorkflow(initial.modules.map(module => module.id)));
  assert.equal(read(setup, '.codex/skills/project-workflow/SKILL.md'), read(setup, '.claude/skills/project-workflow/SKILL.md'));
  assert.match(read(setup, `${kit}/PROJECT_RULES.md`), /Updated fixture task rule/);
  if (initial.configuration.installGlobalSkills) {
    for (const client of ['.claude', '.codex']) {
      assert.equal(readFileSync(join(setup.user, client, 'skills/ants/SKILL.md'), 'utf8'), read(setup, client + '/skills/ants/SKILL.md'));
      assert.match(read(setup, client + '/skills/ants/SKILL.md'), /Candidate fixture ANTS guidance/);
    }
  }
  assert.match(command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]), /0 failure/);
  const updated = snapshot(setup.project), updatedUser = snapshot(setup.user);
  update(setup, ['--expect-plan', preview(setup).plan]);
  assert.deepEqual(snapshot(setup.project), updated);
  assert.deepEqual(snapshot(setup.user), updatedUser);
});

test('update plan refuses stale source, stale editable target, missing approval and wrong exact revision', context => {
  const setup = updateFixture(context);
  let plan = preview(setup).plan;
  assert.match(update(setup, [], false), /approval missing or stale/);
  assert.match(update(setup, ['--dry-run', '--revision', '0'.repeat(40)], false), /exact checked-out full SHA/);
  writeFileSync(join(setup.project, 'AGENTS.md'), read(setup, 'AGENTS.md') + '\nConcurrent user edit\n');
  let before = snapshot(setup.project);
  assert.match(update(setup, ['--expect-plan', plan], false), /approval missing or stale/);
  assert.deepEqual(snapshot(setup.project), before);
  plan = preview(setup).plan;
  const workflow = join(setup.source, 'core/skills/project-workflow/SKILL.md');
  writeFileSync(workflow, readFileSync(workflow, 'utf8') + '\nConcurrent source edit\n');
  before = snapshot(setup.project);
  assert.match(update(setup, ['--expect-plan', plan], false), /approval missing or stale/);
  assert.deepEqual(snapshot(setup.project), before);
});

for (const scenario of ['managed edit', 'user collision', 'removed file', 'dependency', 'downgrade', 'global divergence', 'unknown lineage', 'incompatible dependency', 'lock', 'selection change', 'missing source']) {
  test(`update rejects ${scenario} without mutation`, context => {
    const setup = updateFixture(context, ['--profile', 'minimal'], scenario === 'global divergence' ? 'INSTALL_GLOBAL_SKILLS=true\n' : '');
    let expected;
    if (scenario === 'managed edit') {
      writeFileSync(join(setup.project, '.claude/skills/project-workflow/SKILL.md'), 'User changed managed skill');
      expected = /Managed file changed/;
    } else if (scenario === 'user collision') {
      writeFileSync(join(setup.source, 'core/skills/project-workflow/local.md'), 'Package asset');
      writeFileSync(join(setup.project, '.claude/skills/project-workflow/local.md'), 'User asset');
      expected = /Collision/;
    } else if (scenario === 'removed file') {
      rmSync(join(setup.source, 'core/skills/branch-router/SKILL.md'));
      expected = /Managed file removal unsupported/;
    } else if (scenario === 'dependency' || scenario === 'downgrade') {
      const path = join(setup.source, 'modules/tasks/module.json');
      const manifest = JSON.parse(readFileSync(path));
      if (scenario === 'dependency') manifest.requires = { reporting: '*' };
      else manifest.version = '0.9.0';
      writeFileSync(path, JSON.stringify(manifest));
      expected = scenario === 'dependency' ? /would change installed modules/ : /downgrade refused/;
    } else if (scenario === 'global divergence') {
      writeFileSync(join(setup.user, '.claude/skills/ants/SKILL.md'), 'Divergent user export');
      expected = /Managed file changed/;
    } else if (scenario === 'incompatible dependency') {
      const path = join(setup.source, 'modules/tasks/module.json');
      const manifest = JSON.parse(readFileSync(path));
      manifest.requires = { memory: '99.0.0' };
      writeFileSync(path, JSON.stringify(manifest));
      expected = /Incompatible version/;
    } else if (scenario === 'lock') {
      mkdirSync(join(setup.project, '.workflow-install.lock'));
      expected = /Another workflow installation is active/;
    } else if (scenario === 'selection change') {
      expected = /preserves selection and settings/;
    } else if (scenario === 'missing source') {
      rmSync(join(setup.source, 'modules/tasks'), { recursive: true });
      expected = /Update source missing/;
    } else {
      const inventory = state(setup);
      inventory.source = { revision: '0'.repeat(40), fingerprint: 'unknown', dirty: false };
      writeFileSync(join(setup.project, kit, 'kit.json'), JSON.stringify(inventory));
      expected = /unavailable or not an ancestor/;
    }
    const before = snapshot(setup.project), userBefore = snapshot(setup.user);
    assert.match(update(setup, scenario === 'selection change' ? ['--dry-run', '--modules', 'reporting'] : ['--dry-run'], false), expected);
    assert.deepEqual(snapshot(setup.project), before);
    assert.deepEqual(snapshot(setup.user), userBefore);
  });
}

test('update rechecks source and target under lock and rolls back injected write failure', context => {
  const setup = updateFixture(context);
  const plan = preview(setup).plan;
  const before = snapshot(setup.project), userBefore = snapshot(setup.user);
  for (const failurePoint of [1, 3, 'inventory']) {
    assert.throws(() => updateKit({ ...updateOptions(setup), expectPlan: plan, afterWrite: count => {
      if (count === failurePoint || (failurePoint === 'inventory' && state(setup).source)) throw new Error('Injected update failure');
    } }), /Injected update failure/);
    assert.deepEqual(snapshot(setup.project), before);
    assert.deepEqual(snapshot(setup.user), userBefore);
  }
  const workflow = join(setup.source, 'core/skills/project-workflow/SKILL.md');
  assert.throws(() => updateKit({ ...updateOptions(setup), expectPlan: plan, beforeApply: () => writeFileSync(workflow, readFileSync(workflow, 'utf8') + '\nLate edit\n') }), /Concurrent source change/);
  assert.deepEqual(snapshot(setup.project), before);
  const nextPlan = preview(setup).plan;
  assert.throws(() => updateKit({ ...updateOptions(setup), expectPlan: nextPlan, beforeApply: () => writeFileSync(join(setup.project, 'AGENTS.md'), read(setup, 'AGENTS.md') + '\nLate local edit\n') }), /Concurrent change/);
  assert.equal(read(setup, '.claude/skills/project-workflow/SKILL.md'), Buffer.from(before['.claude/skills/project-workflow/SKILL.md'].split(':').slice(1).join(':'), 'base64').toString());
  assert.equal(existsSync(join(setup.project, '.workflow-install.lock')), false);
});

test('update detects concurrent mode change before replacing a later file and restores prior writes', context => {
  const setup = updateFixture(context);
  const plan = preview(setup).plan;
  const mirrorPath = join(setup.project, '.codex/skills/project-workflow/SKILL.md');
  const previousContent = read(setup, '.claude/skills/project-workflow/SKILL.md');
  assert.throws(() => updateKit({ ...updateOptions(setup), expectPlan: plan, afterWrite: count => {
    if (count === 1) chmodSync(mirrorPath, 0o600);
  } }), /Concurrent change/);
  assert.equal(read(setup, '.claude/skills/project-workflow/SKILL.md'), previousContent);
  assert.equal(lstatSync(mirrorPath).mode & 0o777, 0o600);
  assert.equal(existsSync(join(setup.project, '.workflow-install.lock')), false);
});

test('single kit directory: outside TASKS_DIR only agent discovery points are written', context => {
  const setup = fixture(context); install(setup, ['--profile', 'complete']);
  assert.deepEqual(readdirSync(setup.project).filter(name => name !== '.git').sort(), ['.claude', '.codex', 'AGENTS.md', 'CLAUDE.md', 'planning notes']);
  assert.deepEqual(readdirSync(join(setup.project, '.claude')).sort(), ['agents', 'settings.json', 'skills']);
  assert.deepEqual(readdirSync(join(setup.project, '.codex')).sort(), ['hooks.json', 'skills']);
  for (const file of state(setup).files) {
    assert.ok(file.path.startsWith('planning notes/tasks/') || /^\.(claude|codex)\/skills\//.test(file.path) || file.path.startsWith('.claude/agents/') ||
      ['.claude/settings.json', '.codex/hooks.json', 'AGENTS.md', 'CLAUDE.md'].includes(file.path), file.path);
  }
  assert.match(read(setup, 'CLAUDE.md'), /\[planning notes\/tasks\/\.workflow\/PROJECT_RULES\.md\]\(<planning notes\/tasks\/\.workflow\/PROJECT_RULES\.md>\)/);
});

test('CLI: init from a feature branch protects the remote default and honors explicit configuration', context => {
  for (const { remote, defaultBranch, configuredBranch } of [
    { remote: 'origin', defaultBranch: 'main' },
    { remote: 'upstream', defaultBranch: 'release/stable' },
    { remote: 'origin', defaultBranch: 'main', configuredBranch: 'integration' },
  ]) {
    const setup = fixture(context, configuredBranch ? `DEFAULT_BRANCH=${configuredBranch}\n` : '');
    const git = (argumentsList, expectedSuccess = true) =>
      command('git', ['-C', setup.project, ...argumentsList], expectedSuccess);
    git(['symbolic-ref', 'HEAD', `refs/heads/${defaultBranch}`]);
    git(['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false',
      'commit', '--allow-empty', '-qm', 'Initial commit']);
    git(['remote', 'add', remote, setup.root]);
    git(['update-ref', `refs/remotes/${remote}/${defaultBranch}`, 'HEAD']);
    git(['symbolic-ref', `refs/remotes/${remote}/HEAD`, `refs/remotes/${remote}/${defaultBranch}`]);
    git(['switch', '-qc', 'dev/feature']);
    install(setup);
    const protectedBranch = configuredBranch ?? defaultBranch;
    assert.equal(state(setup).configuration.defaultBranch, protectedBranch);

    git(['config', 'user.name', 'Fixture']);
    git(['config', 'user.email', 'fixture@example.invalid']);
    git(['config', 'commit.gpgsign', 'false']);
    git(['config', 'core.hooksPath', `${kit}/scripts/git-hooks`]);
    git(['commit', '--allow-empty', '-qm', 'Feature commit']);
    git(['switch', '-q', ...(configuredBranch ? ['-c'] : []), protectedBranch]);
    const rejectedCommit = git(['commit', '--allow-empty', '-m', 'Direct commit'], false);
    assert.ok(rejectedCommit.includes(`Direct commit blocked on ${protectedBranch}.`), rejectedCommit);
  }
});

test('CLI: configuration accepts Windows line endings', context => {
  const setup = fixture(context);
  writeFileSync(setup.config, [
    '# Windows configuration', '', 'PROJECT_NAME=Windows project', 'TASKS_DIR=planning notes/tasks',
    'BRANCH_STRATEGY=flat', 'REQUIRE_PRECOMMIT=false', 'INSTALL_GLOBAL_SKILLS=false', '',
  ].join('\r\n'));
  command('node', [join(repository, 'bin/ants.mjs'), 'init', '--target', setup.project, '--yes',
    '--config', setup.config, '--user-root', setup.user]);
  assert.match(read(setup, 'AGENTS.md'), /^# Project context: Windows project\n/);
  assert.ok(state(setup).modules.length > 0);
});

test('CLI: default target is the current Git root, --local excludes the kit directory, add takes module names', context => {
  const setup = fixture(context);
  const subdirectory = join(setup.project, 'src');
  mkdirSync(subdirectory);
  const cli = (args, expectedSuccess = true) => {
    const result = spawnSync('node', [join(repository, 'bin/ants.mjs'), ...args], { cwd: subdirectory, encoding: 'utf8' });
    assert.equal(result.status === 0, expectedSuccess, result.stdout + result.stderr);
    return result.stdout + result.stderr;
  };
  cli(['init', '--yes', '--local', '--config', setup.config, '--user-root', setup.user]);
  assert.match(readFileSync(join(setup.project, '.git/info/exclude'), 'utf8'), /^\/planning notes\/tasks\/$/m);
  assert.doesNotMatch(command('git', ['-C', setup.project, 'status', '--porcelain', '--untracked-files=all']), /planning notes/);
  assert.equal(existsSync(join(setup.project, '.gitignore')), false);
  cli(['add', 'reporting']);
  assert.ok(state(setup).modules.some(module => module.id === 'reporting'));
  assert.match(cli(['doctor']), /0 failure/);
  assert.match(cli(['init', '--yes'], false), /already installed/);
  assert.match(cli(['update'], false), /approval missing or stale.*--yes/);
});

test('npm package: install, doctor and update from an extracted package identified by name@version', context => {
  const setup = fixture(context);
  const packDirectory = join(setup.root, 'package source');
  mkdirSync(packDirectory);
  const packed = spawnSync('npm', ['pack', '--json', '--pack-destination', packDirectory], { cwd: repository, encoding: 'utf8' });
  assert.equal(packed.status, 0, packed.stderr);
  const [{ filename, files }] = JSON.parse(packed.stdout);
  const packagedPaths = files.map(file => file.path);
  for (const required of ['bin/ants.mjs', 'core/skills/project-workflow/SKILL.md', 'modules/tasks/module.json',
    'templates/project/.workflow/runtime/update.mjs', 'templates/project/.claude/settings.json', 'VERSION', 'LICENSE']) assert.ok(packagedPaths.includes(required), required);
  assert.equal(packagedPaths.some(path => /^(tests|\.github|tasks)\//.test(path)), false);
  command('tar', ['-xzf', join(packDirectory, filename.split('/').pop()), '-C', packDirectory]);
  const packageBin = join(packDirectory, 'package/bin/ants.mjs');
  const { name, version } = JSON.parse(readFileSync(join(repository, 'package.json')));
  command('node', [packageBin, 'init', '--target', setup.project, '--yes', '--config', setup.config, '--user-root', setup.user]);
  assert.match(command('node', [packageBin, 'doctor', '--target', setup.project]), /0 failure/);
  assert.match(command('node', [packageBin, 'update', '--target', setup.project, '--yes']), /Workflow kit updated/);
  assert.deepEqual(state(setup).source, { package: `${name}@${version}`, fingerprint: state(setup).source.fingerprint });
  const updated = snapshot(setup.project);
  command('node', [packageBin, 'update', '--target', setup.project, '--yes']);
  assert.deepEqual(snapshot(setup.project), updated);
  assert.match(command('node', [packageBin, 'update', '--target', setup.project, '--dry-run', '--revision', '0'.repeat(40)], false), /requires a Git checkout/);
});

test('package.json and VERSION announce the same kit version', () => {
  assert.equal(JSON.parse(readFileSync(join(repository, 'package.json'))).version, readFileSync(join(repository, 'VERSION'), 'utf8').trim());
});

// Last commit of the 0.1 root-level layout. Shallow clones and archives lack it; the test is then skipped.
const legacyRevision = '706be410661765c831095fae712e9404ce6a2384';
const legacyAvailable = spawnSync('git', ['-C', repository, 'cat-file', '-e', `${legacyRevision}^{commit}`]).status === 0 &&
  spawnSync('rsync', ['--version']).status === 0;
test('update migrates a 0.1 root-level installation into the task directory', { skip: !legacyAvailable && '0.1 revision or rsync unavailable' }, context => {
  const setup = fixture(context);
  const legacyKit = join(setup.root, 'legacy kit');
  mkdirSync(legacyKit);
  const archive = spawnSync('git', ['-C', repository, 'archive', '--format=tar', legacyRevision]);
  assert.equal(spawnSync('tar', ['-x', '-C', legacyKit], { input: archive.stdout }).status, 0);
  writeFileSync(join(setup.project, 'CLAUDE.md'), '# Local rules\n');
  command('bash', [join(legacyKit, 'install.sh'), '--target', setup.project, '--user-root', setup.user, '--non-interactive',
    '--config', setup.config, '--profile', 'complete']);
  const memory = join(setup.project, 'planning notes/tasks/PROJECT_MEMORY.md');
  writeFileSync(memory, '# Edited memory\n');
  mkdirSync(join(setup.project, '.workflow/local'));
  writeFileSync(join(setup.project, '.workflow/local/policy.md'), 'Unmanaged local policy.\n');
  const legacyEnvironment = read(setup, '.workflow-kit.env');
  assert.match(add(setup, ['--modules', 'reporting'], false), /run update first/);
  const before = snapshot(setup.project);
  const output = update({ ...setup, source: repository }, ['--dry-run']);
  assert.match(output, /Layout: migrate the 0\.1 root-level kit into planning notes\/tasks\/\.workflow/);
  for (const removed of ['.workflow-kit.json', '.workflow-kit.env', '.workflow/runtime/update.mjs', '.claude/scripts/weekly-report-status.sh', '.claude/hooks/show-handoff.sh']) {
    assert.match(output, new RegExp(`REMOVE project:${removed.replaceAll('.', '\\.')}`), removed);
  }
  assert.deepEqual(snapshot(setup.project), before);
  update({ ...setup, source: repository }, ['--expect-plan', output.match(/^Plan: ([a-f0-9]{64})$/m)[1]]);
  assert.deepEqual(readdirSync(setup.project).filter(name => name !== '.git').sort(), ['.claude', '.codex', '.workflow', 'AGENTS.md', 'CLAUDE.md', 'planning notes']);
  assert.deepEqual(snapshot(join(setup.project, '.workflow')), { local: 'directory', 'local/policy.md': before['.workflow/local/policy.md'] });
  assert.deepEqual(readdirSync(join(setup.project, '.claude')).sort(), ['agents', 'settings.json', 'skills']);
  assert.equal(read(setup, `${kit}/kit.env`), legacyEnvironment);
  assert.equal(readFileSync(memory, 'utf8'), '# Edited memory\n');
  assert.match(read(setup, 'CLAUDE.md'), /^# Local rules\n/);
  assert.match(read(setup, 'CLAUDE.md'), /Read `planning notes\/tasks\/\.workflow\/kit\.env`/);
  assert.doesNotMatch(read(setup, 'CLAUDE.md') + read(setup, 'AGENTS.md'), /\.workflow-kit\.env/);
  assert.match(command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]), /0 failure/);
  assert.match(command('bash', [join(setup.project, kit, 'hooks/show-handoff.sh')]), /Reporting/);
  const migrated = snapshot(setup.project);
  const repeat = update({ ...setup, source: repository }, ['--dry-run']);
  update({ ...setup, source: repository }, ['--expect-plan', repeat.match(/^Plan: ([a-f0-9]{64})$/m)[1]]);
  assert.deepEqual(snapshot(setup.project), migrated);
});

// 0.9.3 is the last release before learning verdicts. Shallow clones lack it; the test is then skipped.
const learningBaseline = 'd13b148';
const learningBaselineAvailable = spawnSync('git', ['-C', repository, 'cat-file', '-e', `${learningBaseline}^{commit}`]).status === 0;
test('update from 0.9.3 keeps untagged bug ledgers and their index while installing learning verdicts', { skip: !learningBaselineAvailable && '0.9.3 revision unavailable' }, context => {
  const setup = fixture(context);
  const previousKit = join(setup.root, 'previous kit');
  mkdirSync(previousKit);
  const archive = spawnSync('git', ['-C', repository, 'archive', '--format=tar', learningBaseline]);
  assert.equal(spawnSync('tar', ['-x', '-C', previousKit], { input: archive.stdout }).status, 0);
  command('bash', [join(previousKit, 'install.sh'), '--target', setup.project, '--user-root', setup.user, '--non-interactive',
    '--config', setup.config, '--modules', 'tasks,memory,quality,bugs']);
  const bugs = join(setup.project, tasksDirectory, 'bugs');
  writeFileSync(join(bugs, 'README.md'), read(setup, tasksDirectory + '/bugs/README.md').replace('|---|---|---|', '|---|---|---|\n| Parser | [parser.md](parser.md) | malformed frames |'));
  writeFileSync(join(bugs, 'parser.md'), '# Parser\n\n| Date | Fix | Introduced | Branch | Severity | Files | Root Cause | Correction | Test | Prevention |\n|---|---|---|---|---|---|---|---|---|---|\n| 2026-12-01 | abc1234 | unknown | main | normal | parse.mjs | Empty frame accepted | Reject it | parse.test.mjs | none |\n');
  const before = snapshot(setup.project);
  const output = update({ ...setup, source: repository }, ['--dry-run']);
  assert.match(output, /DIFF project:\.claude\/skills\/bug-fix-trace\/SKILL\.md/);
  assert.deepEqual(snapshot(setup.project), before);
  update({ ...setup, source: repository }, ['--expect-plan', output.match(/^Plan: ([a-f0-9]{64})$/m)[1]]);
  for (const path of ['bugs/README.md', 'bugs/parser.md']) {
    assert.equal(snapshot(setup.project)[tasksDirectory + '/' + path], before[tasksDirectory + '/' + path], path);
  }
  assert.equal(Object.hasOwn(state(setup).configuration, 'guidance'), false);
  assert.match(sessionGuidance(setup), /standard \(default\)/);
  assert.equal(read(setup, '.codex/skills/bug-fix-trace/SKILL.md'), rendered(readFileSync(join(repository, 'modules/bugs/skills/bug-fix-trace/SKILL.md'), 'utf8')));
  assert.deepEqual(state(setup).modules.filter(module => ['bugs', 'quality'].includes(module.id)).map(module => module.version).sort(), ['1.3.0', '1.4.0']);
  assert.match(command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]), /0 failure\(s\), 0 warning\(s\)/);
});

test('project-workflow is regenerated by add: new skills appear in slot order, mirrors stay identical', context => {
  const setup = fixture(context); install(setup, ['--profile', 'minimal']);
  const workflow = file => read(setup, `.claude/skills/project-workflow/${file}`);
  assert.doesNotMatch(workflow('SKILL.md'), /next-change|done-check|design gates/);
  assert.doesNotMatch(workflow('references/routes.md'), /review-gate|bug-triage|teach/);
  add(setup, ['--modules', 'quality,learning']);
  const installed = state(setup).modules.map(module => module.id);
  for (const file of ['SKILL.md', 'references/routes.md', 'references/before-writing.md', 'references/verification.md']) {
    assert.equal(workflow(file), generatedWorkflow(installed, file), file);
    assert.equal(read(setup, `.codex/skills/project-workflow/${file}`), workflow(file), file);
  }
  assert.match(workflow('SKILL.md'), /`validate-task` when behavior[^]*`next-change` for a structural choice[^]*`reuse` when compatible code or test evidence is missing/);
  assert.match(workflow('references/routes.md'), /\| Question \| Relevant project evidence\. Use `teach` for requested learning or `explain-simply` for an accessible explanation\. \|/);
  // Bullets keep manifest order inside a slot: design gates first, then implementation gates.
  const gates = [...workflow('references/before-writing.md').matchAll(/^- `([a-z-]+)`/gm)].map(match => match[1]);
  const quality = JSON.parse(readFileSync(join(repository, 'modules/quality/module.json')));
  assert.deepEqual(gates, ['design', 'gates'].flatMap(slot => quality.routes.filter(route => route.slot === slot).map(route => route.skill)));
  assert.ok(state(setup).modules.find(module => module.id === 'quality').routes.length > 0);
  assert.match(command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')]), /0 failure/);
});

test('external module routes its own skill into project-workflow; doctor rejects a route to a missing skill', context => {
  const setup = fixture(context); install(setup, ['--profile', 'minimal']);
  const source = makeModule(setup, 'stack-notes', { routes: [{ intent: 'audit', slot: 'review', skill: 'stack-notes', trigger: 'for stack questions' }] });
  add(setup, ['--module', source]);
  for (const client of ['.claude', '.codex']) {
    assert.match(read(setup, `${client}/skills/project-workflow/references/routes.md`), /\| Audit \/ review \| Use `stack-notes` for stack questions\. Keep an audit read-only\. \|/);
  }
  const doctor = healthy => command('bash', [join(setup.project, kit, 'scripts/workflow-doctor.sh')], healthy);
  assert.match(doctor(true), /0 failure/);
  const inventory = state(setup);
  inventory.modules.find(module => module.id === 'stack-notes').routes.push({ intent: 'audit', slot: 'review', skill: 'review-gate' });
  writeFileSync(join(setup.project, kit, 'kit.json'), JSON.stringify(inventory, null, 2) + '\n');
  assert.match(doctor(false), /Routed skill not installed: \.claude\/skills\/review-gate \(stack-notes\)/);
});

test('add completes routes missing from an inventory written before generated routing', context => {
  const setup = fixture(context); install(setup, ['--profile', 'minimal']);
  const inventory = state(setup);
  for (const module of inventory.modules) delete module.routes;
  writeFileSync(join(setup.project, kit, 'kit.json'), JSON.stringify(inventory, null, 2) + '\n');
  add(setup, ['--modules', 'bugs']);
  assert.match(read(setup, '.claude/skills/project-workflow/SKILL.md'), /Use `ants` for meaningful work/);
  assert.match(read(setup, '.claude/skills/project-workflow/references/routes.md'), /`bug-triage` before diagnosis/);
  assert.ok(state(setup).modules.find(module => module.id === 'tasks').routes.length > 0);
});

test('a project-workflow source naming an unknown slot is refused', () => {
  assert.throws(() => renderWorkflowSource('{{routes:implementation.anywhere}}\n', []), /Unknown route slot in project-workflow: implementation\.anywhere/);
  assert.equal(renderWorkflowSource('Keep.\n{{when:audit.review|Only with a reviewer.}}\nEnd.  \n', []), 'Keep.\nEnd.  \n');
});
