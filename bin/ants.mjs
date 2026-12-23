#!/usr/bin/env node
import { dirname, resolve, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { appendFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline';
import { updateKit } from '../templates/project/.workflow/runtime/update.mjs';
import { installOrAdd } from '../templates/project/.workflow/runtime/manage.mjs';
import { loadCatalog, officialModules } from '../templates/project/.workflow/runtime/catalog.mjs';
import { refine } from '../templates/project/.workflow/runtime/refine.mjs';
import { verify } from '../templates/project/.workflow/runtime/verify.mjs';
import { verificationCommands, phasedVerificationCommands } from '../templates/project/.workflow/runtime/verification-config.mjs';
import { guidance } from '../templates/project/.workflow/runtime/guidance.mjs';
import { doctor, loadState } from '../templates/project/.workflow/runtime/doctor.mjs';
import { locateInstallation, validateTasksDirectory } from '../templates/project/.workflow/runtime/layout.mjs';
import { branchRoleKeys, initQuestions, projectQuestionSettings } from './init-questionnaire.mjs';

const kitRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const usage = `Usage: ants <command> [options]

Commands:
  init      Install the kit into a Git project (alias: install)
  add       Add modules: add reporting quality, or --modules ids / --module PATH
  update    Preview the update, then apply it after confirmation
  guidance  Print the session instruction: guidance [light|standard|guided]
  doctor    Check the installation without modifying it
  verify    Run configured project checks
  refine    Preview or promote an evidence-backed workflow change
  list      List available modules

Options:
  --target PATH          Project root (default: Git root of the current directory)
  --dry-run              Show the plan without writing anything
  -y, --yes              Use defaults without questions; apply an update without asking
  --config FILE          Project configuration (see examples/project.env)
  --phase NAME           Select verification for quick or delivery (default: standard checks)
  --integrity            Include declarative installation checks in verify
  --json                 Print a machine-readable verification report
  --summary              Save verify output locally and show only failure tails
  --timeout SECONDS      Time budget for verification commands (default: 300)
  --record PATH          Refinement record relative to the project root
  --tip SHA              Exact refinement evidence commit
  --approve-plan HASH    Human approval of the exact refinement plan
  --tasks-dir PATH       Single kit directory (default: tasks)
  --local                Keep the tasks directory out of Git (.git/info/exclude)
  --guidance LEVEL       Set project guidance at init: light | standard | guided
  --profile NAME         minimal | continuity | complete
  --modules IDS          Comma-separated module IDs
  --module PATH          External module directory (repeatable)
  --catalog PATH         Additional module catalog (repeatable)
  --set MODULE.KEY=VALUE Module setting on first activation
  --user-root PATH       Destination of user-level skill exports (default: $HOME)
  --expect-plan HASH     Apply exactly the update plan printed by --dry-run
  --revision SHA         Require this exact checkout revision for update`;

const checkKeys = [...Object.keys(verificationCommands), ...Object.keys(phasedVerificationCommands)];
const configurationKeys = ['PROJECT_NAME', 'DEFAULT_BRANCH', 'BRANCH_STRATEGY', 'FEATURE_BRANCH_PREFIX', 'BRANCH_POLICY_FILE',
  'TASKS_DIR', 'DEV_COMMAND', ...projectQuestionSettings, ...checkKeys, 'REQUIRE_PRECOMMIT',
  'INSTALL_GLOBAL_SKILLS', 'REPORT_TIMEZONE', 'TRACK_TASKS_DIR'];
const shellKeys = ['PROJECT_NAME', 'TASKS_DIR', 'DEFAULT_BRANCH', 'BRANCH_STRATEGY', 'FEATURE_BRANCH_PREFIX',
  'DEV_COMMAND', ...projectQuestionSettings, ...checkKeys, 'REQUIRE_PRECOMMIT', 'INSTALL_GLOBAL_SKILLS'];

function git(args) {
  const result = spawnSync('git', args, { encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() : null;
}

function detectDefaultBranch(projectRoot) {
  const remoteNames = (git(['-C', projectRoot, 'remote']) ?? '').split('\n').filter(Boolean);
  const remote = remoteNames.length === 1 ? remoteNames[0] : 'origin';
  const remotePrefix = `refs/remotes/${remote}/`;
  const remoteHead = git(['-C', projectRoot, 'symbolic-ref', '--quiet', `${remotePrefix}HEAD`]);
  if (remoteHead?.startsWith(remotePrefix)) return remoteHead.slice(remotePrefix.length);
  return git(['-C', projectRoot, 'symbolic-ref', '--short', 'HEAD']) ?? 'main';
}

function parseArguments(command, argumentsList) {
  const options = { catalogs: [join(kitRoot, 'modules')], sources: [], settings: {}, positional: [], dryRun: false, yes: false };
  const valueFlags = { '--target': 'target', '--config': 'config', '--tasks-dir': 'tasksDirectory', '--user-root': 'userRoot',
    '--guidance': 'guidance', '--profile': 'profile', '--phase': 'phase', '--timeout': 'timeout',
    '--record': 'record', '--tip': 'tip', '--approve-plan': 'approvePlan', '--expect-plan': 'expectPlan', '--revision': 'revision' };
  while (argumentsList.length) {
    const flag = argumentsList.shift();
    if (command === 'guidance' && flag.startsWith('-') && !['--target', '--help', '-h'].includes(flag)) {
      throw new Error('Use guidance [LEVEL] [--target PATH]');
    }
    if (flag === '--guidance') {
      if (!['init', 'install'].includes(command)) throw new Error('--guidance is an init-only option');
      if (options.guidance !== undefined) throw new Error('Specify --guidance only once');
    }
    if (flag === '--summary') { options.summary = true; continue; }
    if (flag === '--json') { options.json = true; continue; }
    if (flag === '--integrity') { options.integrity = true; continue; }
    if (flag === '--dry-run') { options.dryRun = true; continue; }
    if (flag === '--yes' || flag === '-y' || flag === '--non-interactive') { options.yes = true; continue; }
    if (flag === '--local') { options.local = true; continue; }
    if (flag === '--help' || flag === '-h') { options.help = true; continue; }
    if (!flag.startsWith('-')) { options.positional.push(flag); continue; }
    const value = argumentsList.shift();
    if (!value || value.startsWith('--')) throw new Error(`Missing value for ${flag}`);
    if (Object.hasOwn(valueFlags, flag)) options[valueFlags[flag]] = value;
    else if (flag === '--modules') options.modules = value.split(',');
    else if (flag === '--module') options.sources.push(value);
    else if (flag === '--catalog') options.catalogs.push(value);
    else if (flag === '--set') {
      const separator = value.indexOf('=');
      if (separator < 1) throw new Error('Setting must be module.key=value');
      options.settings[value.slice(0, separator)] = value.slice(separator + 1);
    } else throw new Error(`Unknown argument: ${flag}`);
  }
  return options;
}

function resolveTarget(target) {
  if (target === undefined) {
    const root = git(['rev-parse', '--show-toplevel']);
    if (!root) throw new Error('Run inside a Git repository or pass --target PATH');
    return root;
  }
  if (!existsSync(target) || !statSync(target).isDirectory()) throw new Error(`Target directory does not exist: ${target}`);
  const projectRoot = resolve(target);
  if (git(['-C', projectRoot, 'rev-parse', '--show-toplevel']) !== projectRoot) throw new Error(`Target must be a Git repository root: ${projectRoot}`);
  return projectRoot;
}

function loadConfiguration(path) {
  if (!existsSync(path)) throw new Error(`Config not found: ${path}`);
  const values = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const separator = line.indexOf('=');
    const key = separator < 0 ? line : line.slice(0, separator);
    if (!configurationKeys.includes(key)) throw new Error(`Unknown config key: ${key}`);
    values[key] = separator < 0 ? '' : line.slice(separator + 1);
  }
  return values;
}

// Lines are queued so that answers typed or pasted ahead of their question are not lost.
async function askAll(questions) {
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  const lines = [], waiting = [];
  let closed = false;
  prompt.on('line', line => waiting.length ? waiting.shift()(line) : lines.push(line));
  prompt.on('SIGINT', () => prompt.close());
  prompt.on('close', () => { closed = true; while (waiting.length) waiting.shift()(null); });
  const nextLine = () => lines.length ? Promise.resolve(lines.shift()) : closed ? Promise.resolve(null) : new Promise(resolve => waiting.push(resolve));
  try {
    const answers = {};
    const questionnaire = typeof questions === 'function' ? questions(answers) : questions;
    for (const [key, question, fallback, canSkip] of questionnaire) {
      prompt.setPrompt(`${question} [${fallback}]: `);
      prompt.prompt();
      const line = await nextLine();
      if (line === null) throw new Error('Aborted; no files were written');
      const answer = line.trim();
      answers[key] = canSkip && answer === ':skip' ? '' : answer || fallback;
    }
    return answers;
  } finally { prompt.close(); }
}

function checkBoolean(values, key) {
  if (!['true', 'false'].includes(values[key])) throw new Error(`Invalid ${key}`);
  return values[key] === 'true';
}

async function install(options) {
  const projectRoot = resolveTarget(options.target);
  if (locateInstallation(projectRoot)) throw new Error('Workflow kit already installed; use add or update');
  const configuration = options.config ? loadConfiguration(options.config) : {};
  const values = { PROJECT_NAME: basename(projectRoot),
    DEFAULT_BRANCH: configuration.DEFAULT_BRANCH ?? detectDefaultBranch(projectRoot), BRANCH_STRATEGY: 'flat',
    FEATURE_BRANCH_PREFIX: 'dev/', BRANCH_POLICY_FILE: '', TASKS_DIR: 'tasks', DEV_COMMAND: '',
    ...Object.fromEntries([...checkKeys, ...projectQuestionSettings].map(key => [key, ''])), REQUIRE_PRECOMMIT: 'false', INSTALL_GLOBAL_SKILLS: 'false',
    REPORT_TIMEZONE: 'Europe/Paris', TRACK_TASKS_DIR: 'true', ...configuration };
  if (options.tasksDirectory) values.TASKS_DIR = options.tasksDirectory;
  if (options.local) values.TRACK_TASKS_DIR = 'false';
  if (!values.PROJECT_NAME) values.PROJECT_NAME = basename(projectRoot);
  let selection = options.modules ? undefined : options.profile;
  if (!options.yes && process.stdin.isTTY) {
    const refs = git(['-C', projectRoot, 'for-each-ref', '--format=%(refname)', 'refs/heads', 'refs/remotes']) ?? '';
    const branchNames = [...new Set(refs.split('\n').map(ref => ref.replace(/^refs\/(?:heads\/|remotes\/[^/]+\/)/, '')))];
    const answers = await askAll(currentAnswers =>
      initQuestions(options, values, configuration, projectRoot, branchNames, currentAnswers));
    Object.assign(values, Object.fromEntries(Object.entries(answers).filter(([key]) => configurationKeys.includes(key))));
    if (answers.TRACK) values.TRACK_TASKS_DIR = /^y(es)?$/i.test(answers.TRACK) ? 'true' : 'false';
    if (answers.SELECTION) {
      if (['minimal', 'continuity', 'complete'].includes(answers.SELECTION)) selection = answers.SELECTION;
      else options.modules = answers.SELECTION.split(',').map(value => value.trim()).filter(Boolean);
    }
  }
  if (!['flat', 'trunk', 'custom'].includes(values.BRANCH_STRATEGY)) throw new Error('Invalid BRANCH_STRATEGY');
  for (const key of branchRoleKeys) {
    if (values[key] && (values[key].startsWith('-') || git(['-C', projectRoot, 'check-ref-format', `refs/heads/${values[key]}`]) === null)) {
      throw new Error(`Invalid ${key}: ${values[key]}`);
    }
  }
  const requirePrecommit = checkBoolean(values, 'REQUIRE_PRECOMMIT');
  const installGlobalSkills = checkBoolean(values, 'INSTALL_GLOBAL_SKILLS');
  const trackTasksDirectory = checkBoolean(values, 'TRACK_TASKS_DIR');
  validateTasksDirectory(values.TASKS_DIR);
  let branchPolicy = values.BRANCH_POLICY_FILE;
  if (values.BRANCH_STRATEGY === 'custom') {
    if (branchPolicy && !existsSync(branchPolicy)) branchPolicy = resolve(projectRoot, branchPolicy);
    if (!branchPolicy || !existsSync(branchPolicy)) throw new Error('Custom strategy requires BRANCH_POLICY_FILE');
  }
  const userRoot = options.userRoot ?? process.env.CODEX_WORKFLOW_USER_ROOT ?? process.env.HOME;
  installOrAdd({ command: 'install', target: projectRoot, kitRoot, catalogs: options.catalogs, sources: options.sources,
    settings: options.settings, dryRun: options.dryRun, modules: options.modules, profile: selection, userRoot,
    configuration: { projectName: values.PROJECT_NAME, tasksDirectory: values.TASKS_DIR, reportTimezone: values.REPORT_TIMEZONE,
      userRoot, installGlobalSkills, requirePrecommit, defaultBranch: values.DEFAULT_BRANCH, branchStrategy: values.BRANCH_STRATEGY,
      featureBranchPrefix: values.FEATURE_BRANCH_PREFIX, guidance: options.guidance },
    shellValues: Object.fromEntries(shellKeys.map(key => [key, values[key]])), branchPolicy,
    kitVersion: readFileSync(join(kitRoot, 'VERSION'), 'utf8').trim() });
  if (!trackTasksDirectory && !options.dryRun) excludeFromGit(projectRoot, values.TASKS_DIR);
}

// A personal exclusion: unlike .gitignore, .git/info/exclude is never committed or shared.
function excludeFromGit(projectRoot, tasksDirectory) {
  const excludePath = resolve(projectRoot, git(['-C', projectRoot, 'rev-parse', '--git-path', 'info/exclude']));
  const pattern = `/${tasksDirectory}/`;
  const current = existsSync(excludePath) ? readFileSync(excludePath, 'utf8') : '';
  if (current.split('\n').includes(pattern)) return;
  mkdirSync(dirname(excludePath), { recursive: true });
  appendFileSync(excludePath, `${current && !current.endsWith('\n') ? '\n' : ''}${pattern}\n`);
  console.log(`EXCLUDE ${pattern} in ${excludePath}`);
}

async function update(options) {
  if (options.positional.length) throw new Error('update preserves selection and settings; use add for new modules');
  const updateOptions = { ...options, target: resolveTarget(options.target), kitRoot };
  if (options.dryRun || options.expectPlan) return updateKit(updateOptions);
  const { plan } = updateKit({ ...updateOptions, dryRun: true, showDiff: false });
  if (!options.yes) {
    if (!process.stdin.isTTY) throw new Error('Plan approval missing or stale; run update --dry-run and pass its exact --expect-plan fingerprint, or use --yes');
    const { answer } = await askAll([['answer', 'Apply this update? y|n', 'n']]);
    if (!/^y(es)?$/i.test(answer)) { console.log('Update cancelled; no files were written.'); return; }
  }
  updateKit({ ...updateOptions, expectPlan: plan, quiet: true });
  console.log('Workflow kit updated.');
}

async function main() {
  if (Number(process.versions.node.split('.')[0]) < 18) throw new Error('Node.js 18 or newer required');
  if (!git(['--version'])) throw new Error('Missing prerequisite: git');
  const [command = 'help', ...rest] = process.argv.slice(2);
  const options = parseArguments(command, [...rest]);
  if (options.help || command === 'help' || command === '--help' || command === '-h') { console.log(usage); return; }
  if (command === 'guidance') {
    if (options.positional.length > 1) throw new Error('Use guidance [LEVEL] [--target PATH]');
    const { state } = loadState(resolveTarget(options.target));
    console.log(guidance(state.configuration.guidance, options.positional[0]));
    return;
  }
  if (command === 'verify' || command === 'refine') {
    const allowed = command === 'verify' ? ['target', 'config', 'phase', 'timeout', 'integrity', 'json', 'summary', 'userRoot'] : ['target', 'record', 'tip', 'approvePlan'];
    const incompatible = Object.keys(options).find(key => !allowed.includes(key) && !['catalogs', 'sources', 'settings', 'positional', 'dryRun', 'yes'].includes(key));
    const hasInstallOptions = options.catalogs.length > 1 || options.sources.length || Object.keys(options.settings).length || options.dryRun || options.yes;
    if (incompatible || hasInstallOptions || options.positional.length !== (command === 'refine' ? 1 : 0)) {
      throw new Error('Invalid arguments for ' + command + '; see ants --help');
    }
  }
  if (command === 'refine') return refine(resolveTarget(options.target), { ...options, action: options.positional[0] });
  if (options.record !== undefined || options.tip !== undefined || options.approvePlan !== undefined) {
    throw new Error('--record, --tip and --approve-plan are refine-only options');
  }
  if (command === 'verify') {
    return verify(resolveTarget(options.target), options);
  }
  if (options.summary || options.json || options.integrity || options.phase !== undefined || options.timeout !== undefined) throw new Error('--summary, --json, --integrity, --phase and --timeout are verify-only options');
  if (['install', 'init'].includes(command) || command === 'add') {
    if (options.expectPlan || options.revision) throw new Error('--expect-plan and --revision are update-only options');
  }
  if (command === 'install' || command === 'init') {
    if (options.positional.length) throw new Error(`Unexpected argument: ${options.positional[0]}`);
    return install(options);
  }
  if (command === 'add') {
    const modules = [...(options.modules ?? []), ...options.positional];
    return installOrAdd({ ...options, command: 'add', target: resolveTarget(options.target), kitRoot, modules: modules.length ? modules : undefined });
  }
  if (command === 'update') return update(options);
  if (command === 'doctor') return doctor(resolveTarget(options.target), options.userRoot);
  if (command === 'list') {
    const { catalog } = loadCatalog(options.catalogs, options.sources);
    for (const { manifest } of catalog.values()) console.log(`${manifest.id}@${manifest.version}\t${manifest.description}`);
    return;
  }
  throw new Error(`Unknown command: ${command}\n\n${usage}`);
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
