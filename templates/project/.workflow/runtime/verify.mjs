import { closeSync, fstatSync, mkdtempSync, openSync, readSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { checkState, loadState } from './doctor.mjs';
import { loadVerificationCommands, phasedVerificationCommands, verificationCommands } from './verification-config.mjs';

function elapsed(started) {
  return Math.round(performance.now() - started);
}

function runCommand(projectRoot, command, timeoutMs, output = process.stderr) {
  return new Promise(resolve => {
    const started = performance.now();
    const child = spawn('bash', ['-c', command], {
      cwd: projectRoot,
      detached: true,
      stdio: ['ignore', output, output],
      env: { ...process.env, BASH_ENV: '' },
    });
    function stopProcessGroup() {
      if (!child.pid) return;
      try { process.kill(-child.pid, 'SIGKILL'); }
      catch (error) { if (error.code !== 'ESRCH') throw error; }
    }
    let timeout = false;
    let interrupted = null;
    function interrupt(signal) {
      interrupted = signal;
      stopProcessGroup();
    }
    process.on('SIGINT', interrupt);
    process.on('SIGTERM', interrupt);
    const timer = setTimeout(() => { timeout = true; stopProcessGroup(); }, timeoutMs);
    function finish(result) {
      clearTimeout(timer);
      process.removeListener('SIGINT', interrupt);
      process.removeListener('SIGTERM', interrupt);
      stopProcessGroup();
      resolve({ ...result, durationMs: elapsed(started) });
    }
    child.once('error', error => finish({ status: 'error', message: error.message }));
    child.once('exit', (code, signal) => {
      if (interrupted) return finish({ status: 'interrupted', signal: interrupted });
      if (timeout) return finish({ status: 'timeout' });
      finish({ status: code === 0 ? 'pass' : 'fail', code, signal });
    });
  });
}

async function runLogged(projectRoot, command, timeoutMs, logPath) {
  const fd = openSync(logPath, 'wx+', 0o600);
  try {
    const result = await runCommand(projectRoot, command, timeoutMs, fd);
    result.logPath = logPath;
    if (result.status !== 'pass') {
      const size = fstatSync(fd).size;
      const tail = Buffer.alloc(Math.min(size, 2048));
      const bytes = readSync(fd, tail, 0, tail.length, size - tail.length);
      result.tail = tail.toString('utf8', 0, bytes);
    }
    return result;
  } finally {
    closeSync(fd);
  }
}

function checkInstallation(projectRoot, userRoot) {
  const started = performance.now();
  try {
    const { state } = loadState(projectRoot);
    const warnings = checkState(state, { project: projectRoot, user: userRoot ?? state.configuration.userRoot });
    return { status: 'pass', warnings, durationMs: elapsed(started) };
  } catch (error) {
    return { status: 'fail', message: error.message, durationMs: elapsed(started) };
  }
}

export async function verify(projectRoot, { config, integrity, json, phase, summary, timeout = '300', userRoot } = {}) {
  if (phase !== undefined && !['quick', 'delivery'].includes(phase)) {
    throw new Error('--phase must be quick or delivery');
  }
  const budgetSeconds = Number(timeout);
  if (!/^\d+$/.test(timeout) || !Number.isSafeInteger(budgetSeconds) || budgetSeconds < 1 || budgetSeconds > 86400) {
    throw new Error('--timeout must be a number of seconds between 1 and 86400');
  }

  const started = performance.now();
  const results = [];
  if (integrity) results.push({ name: 'integrity', ...checkInstallation(projectRoot, userRoot) });
  const values = results[0]?.status === 'fail' ? {} : loadVerificationCommands(projectRoot, config);
  let selectedCommands = verificationCommands;
  if (phase === 'quick') {
    selectedCommands = { QUICK_CHECK_COMMAND: phasedVerificationCommands.QUICK_CHECK_COMMAND };
  } else if (phase === 'delivery' && values.DELIVERY_CHECK_COMMAND?.trim()) {
    selectedCommands = { DELIVERY_CHECK_COMMAND: phasedVerificationCommands.DELIVERY_CHECK_COMMAND };
  }
  const checks = Object.entries(selectedCommands)
    .filter(([key]) => values[key]?.trim())
    .map(([key, name]) => ({ name, command: values[key] }));
  let logDirectory;
  let interrupted = false;
  for (const { name, command } of checks) {
    const remaining = budgetSeconds * 1000 - elapsed(started);
    let result;
    if (interrupted || remaining <= 0) {
      result = { status: 'skipped', message: interrupted ? 'Verification interrupted' : 'Time budget exhausted' };
    } else if (summary) {
      logDirectory ??= mkdtempSync(join(tmpdir(), 'ants-verify-'));
      result = await runLogged(projectRoot, command, remaining, join(logDirectory, name + '.log'));
    } else {
      result = await runCommand(projectRoot, command, remaining);
    }
    results.push({ name, command, ...result });
    interrupted ||= result.status === 'interrupted';
  }

  const passed = results.length > 0 && results.every(result => result.status === 'pass');
  if (json) console.log(JSON.stringify({ schemaVersion: 1, phase: phase ?? 'standard', passed, results }, null, 2));
  else {
    for (const { name, status, durationMs, code, signal, message, logPath, tail, warnings = [] } of results) {
      const details = [durationMs === undefined ? null : durationMs + ' ms',
        code || (summary && code === 0) ? 'exit ' + code : signal, message, logPath].filter(Boolean);
      console.log(status.toUpperCase().padEnd(11) + name + (details.length ? ' (' + details.join(', ') + ')' : ''));
      if (tail) console.log(tail.trimEnd());
      for (const warning of warnings) console.log('WARN       ' + warning);
    }
    if (!results.length) {
      console.log(phase === 'quick' ? 'No quick check configured. Set QUICK_CHECK_COMMAND or run verify for standard checks.'
        : 'No checks configured. Use --config FILE or --integrity.');
    }
    else console.log(results.filter(result => result.status === 'pass').length + '/' + results.length + ' checks passed');
  }
  process.exitCode = passed ? 0 : 1;
}
