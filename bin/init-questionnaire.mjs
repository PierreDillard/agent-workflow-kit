import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { officialModules } from '../templates/project/.workflow/runtime/catalog.mjs';
import { safePath } from '../templates/project/.workflow/runtime/paths.mjs';

const branchQuestions = [
  ['DEVELOPMENT_BRANCH', 'Permanent development branch', ['develop', 'development', 'dev']],
  ['INTEGRATION_BRANCH', 'Permanent integration branch', ['integration']],
  ['TEST_BRANCH', 'Permanent test branch', ['test', 'testing', 'qa']],
  ['STAGING_BRANCH', 'Permanent staging branch', ['staging', 'preprod', 'preproduction']],
];

export const branchRoleKeys = branchQuestions.map(([key]) => key);
export const projectQuestionSettings = [
  ...branchRoleKeys, 'DEV_SERVICES', 'DEV_READY',
  'PACKAGE_CHECK_SCOPE', 'ACCEPTANCE_PROCEDURE', 'BRANCH_DELIVERY_RULES', 'PERFORMANCE_CHECK',
];

function projectEntry(projectRoot, relativePath) {
  try {
    const path = safePath(projectRoot, relativePath);
    return { path, metadata: lstatSync(path) };
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR' || error.message.startsWith('Symlink refused:')) return null;
    throw error;
  }
}

function readProjectMetadata(projectRoot, relativePath) {
  const entry = projectEntry(projectRoot, relativePath);
  if (!entry?.metadata.isFile() || entry.metadata.size > 256 * 1024) return '';
  return readFileSync(entry.path, 'utf8');
}

function hasGitHubDeliveryWorkflow(projectRoot) {
  const directory = '.github/workflows';
  const workflows = projectEntry(projectRoot, directory);
  if (!workflows?.metadata.isDirectory()) return false;
  return readdirSync(workflows.path, { withFileTypes: true })
    .filter(entry => entry.isFile() && /\.ya?ml$/.test(entry.name))
    .some(entry => {
      const content = readProjectMetadata(projectRoot, `${directory}/${entry.name}`);
      return /^[ \t]*(?:pull_request(?:_target)?|merge_group|branches)[ \t]*:/m.test(content) ||
        /^on[ \t]*:[^\r\n]*\b(?:pull_request(?:_target)?|merge_group)\b/m.test(content);
    });
}

function inspectProject(projectRoot) {
  const hasFile = relativePath => projectEntry(projectRoot, relativePath)?.metadata.isFile() ?? false;
  const manifest = readProjectMetadata(projectRoot, 'package.json');
  let projectPackage = {};
  if (manifest) {
    try { projectPackage = JSON.parse(manifest) ?? {}; }
    catch (error) { if (!(error instanceof SyntaxError)) throw error; }
  }
  const lockfiles = {
    npm: ['package-lock.json', 'npm-shrinkwrap.json'],
    pnpm: ['pnpm-lock.yaml'],
    yarn: ['yarn.lock'],
    bun: ['bun.lock', 'bun.lockb'],
  };
  const declaredManager = typeof projectPackage.packageManager === 'string' && projectPackage.packageManager.split('@')[0];
  const managers = Object.keys(lockfiles).filter(manager => lockfiles[manager].some(hasFile));
  const manager = Object.hasOwn(lockfiles, declaredManager) ? declaredManager : managers.length === 1 ? managers[0] : null;
  const scripts = projectPackage.scripts ?? {};
  const scriptCommand = name => manager && typeof scripts[name] === 'string' && scripts[name].trim()
    && !/^echo ["']?Error: no test specified/.test(scripts[name]) ? `${manager} run ${name}` : '';

  const hasMultiplePackages = Array.isArray(projectPackage.workspaces) && projectPackage.workspaces.length > 0 ||
    Array.isArray(projectPackage.workspaces?.packages) && projectPackage.workspaces.packages.length > 0 ||
    ['pnpm-workspace.yaml', 'lerna.json'].some(hasFile);

  return {
    scriptCommand,
    hasMultiplePackages,
    hasAcceptanceCheck: Object.keys(scripts).some(name => /^(?:e2e|test:e2e)(?::|$)/.test(name)) ||
      ['playwright.config.ts', 'playwright.config.js', 'cypress.config.ts', 'cypress.config.js'].some(hasFile),
    hasDeliveryWorkflow: hasGitHubDeliveryWorkflow(projectRoot) || ['.gitlab-ci.yml', '.circleci/config.yml', 'azure-pipelines.yml', 'Jenkinsfile'].some(hasFile),
    hasPerformanceCheck: Object.keys(scripts).some(name => /^(?:bench|benchmark|perf|lighthouse)(?::|$)/.test(name)) ||
      ['.lighthouserc.json', 'lighthouserc.js'].some(hasFile),
  };
}

export function* initQuestions(options, values, configuration, projectRoot, branchNames, answers) {
  const project = inspectProject(projectRoot);
  const optional = (key, label, suggestion = '') =>
    [key, `${label} (:skip to clear)`, Object.hasOwn(configuration, key) ? configuration[key] : suggestion, true];

  yield ['PROJECT_NAME', 'Project name', values.PROJECT_NAME];
  yield ['TASKS_DIR', 'Kit directory (tasks and workflow)', values.TASKS_DIR];
  yield ['DEFAULT_BRANCH', 'Default branch', values.DEFAULT_BRANCH];
  yield ['BRANCH_STRATEGY', 'Branch strategy flat|trunk|custom', values.BRANCH_STRATEGY];
  if (answers.BRANCH_STRATEGY === 'flat') {
    yield ['FEATURE_BRANCH_PREFIX', 'Work branch prefix', values.FEATURE_BRANCH_PREFIX];
  }
  if (answers.BRANCH_STRATEGY === 'custom') {
    yield ['BRANCH_POLICY_FILE', 'Path to your branch policy file', values.BRANCH_POLICY_FILE];
  }
  const assignedBranches = new Set([answers.DEFAULT_BRANCH]);
  for (const [key, label, names] of branchQuestions) {
    const suggested = names.filter(name => branchNames.includes(name) && !assignedBranches.has(name));
    yield optional(key, label, suggested.length === 1 ? suggested[0] : '');
    if (answers[key]) assignedBranches.add(answers[key]);
  }

  yield optional('BUILD_COMMAND', 'Build command', project.scriptCommand('build'));
  yield optional('TEST_COMMAND', 'Test command', project.scriptCommand('test'));
  yield optional('LINT_COMMAND', 'Lint command', project.scriptCommand('lint'));
  const typecheck = project.scriptCommand('typecheck') || project.scriptCommand('check:types');
  if (typecheck || values.TYPECHECK_COMMAND) yield optional('TYPECHECK_COMMAND', 'Type check command', typecheck);

  yield optional('QUICK_CHECK_COMMAND', 'Quick check after an edit',
    project.scriptCommand('check:quick') || project.scriptCommand('test:quick'));
  yield optional('DELIVERY_CHECK_COMMAND', 'Local check command required before a PR or merge (standard checks when empty)',
    project.scriptCommand('check:ci') || project.scriptCommand('verify:ci'));
  yield optional('DEV_COMMAND', 'Local start command', project.scriptCommand('dev') || project.scriptCommand('start'));
  if (answers.DEV_COMMAND) {
    yield optional('DEV_SERVICES', 'Services needed for local startup');
    yield optional('DEV_READY', 'How to tell the project is ready (for example a URL)');
  } else {
    answers.DEV_SERVICES = '';
    answers.DEV_READY = '';
  }

  if (project.hasMultiplePackages || values.PACKAGE_CHECK_SCOPE) {
    yield optional('PACKAGE_CHECK_SCOPE', 'Where to run checks and how to target the changed package');
  }
  if (project.hasAcceptanceCheck || values.ACCEPTANCE_COMMAND || values.ACCEPTANCE_PROCEDURE) {
    yield optional('ACCEPTANCE_COMMAND', 'Acceptance check command (for example an end-to-end test)',
      project.scriptCommand('test:e2e') || project.scriptCommand('e2e'));
    yield optional('ACCEPTANCE_PROCEDURE', 'Manual acceptance scenario and expected result, if applicable');
  }
  if (project.hasDeliveryWorkflow || values.BRANCH_DELIVERY_RULES) {
    yield optional('BRANCH_DELIVERY_RULES', 'Branches requiring a PR and CI checks required before merge');
  }
  if (project.hasPerformanceCheck || values.PERFORMANCE_CHECK) {
    yield optional('PERFORMANCE_CHECK', 'Performance metric, reference or threshold, and how to measure it',
      project.scriptCommand('benchmark') || project.scriptCommand('bench') || project.scriptCommand('perf'));
  }
  if (!options.modules && !options.profile && !options.sources.length) {
    yield ['SELECTION', `Modules (profile minimal|continuity|complete, or ids among ${officialModules.join(',')})`, 'minimal'];
  }
  if (!options.local) yield ['TRACK', 'Version the kit directory in Git? y|n', values.TRACK_TASKS_DIR === 'true' ? 'y' : 'n'];
}
