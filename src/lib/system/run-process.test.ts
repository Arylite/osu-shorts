import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { test } from 'node:test';
import {
  ProcessExitError,
  ProcessNotFoundError,
  ProcessTimeoutError,
  runProcess,
} from './run-process.ts';

test('runProcess resolves with stdout and exit code 0', async () => {
  const result = await runProcess(process.execPath, {
    args: ['-e', 'process.stdout.write("hello")'],
    timeoutMs: 5000,
  });

  assert.equal(result.exitCode, 0);
  assert.equal(result.stdout, 'hello');
});

test('runProcess rejects with ProcessExitError on non-zero exit', async () => {
  await assert.rejects(
    runProcess(process.execPath, {
      args: ['-e', 'process.exit(3)'],
      timeoutMs: 5000,
    }),
    (error: unknown) => {
      assert.ok(error instanceof ProcessExitError);
      assert.equal(error.exitCode, 3);
      return true;
    },
  );
});

test('runProcess rejects with ProcessNotFoundError if missing', async () => {
  await assert.rejects(
    runProcess('osu-shorts-definitely-missing-binary', { timeoutMs: 5000 }),
    (error: unknown) => error instanceof ProcessNotFoundError,
  );
});

test('runProcess kills the whole process tree on timeout', async () => {
  const script = [
    'const { spawn } = require("node:child_process");',
    'const child = spawn(process.execPath,',
    '  ["-e", "setInterval(() => {}, 1000)"],',
    '  { detached: true, stdio: "ignore" });',
    'process.stdout.write(String(child.pid));',
    'setInterval(() => {}, 1000);',
  ].join('\n');

  let grandchildPid = -1;

  await assert.rejects(
    runProcess(process.execPath, {
      args: ['-e', script],
      timeoutMs: 300,
    }),
    (error: unknown) => {
      assert.ok(error instanceof ProcessTimeoutError);
      assert.equal(error.command, process.execPath);
      assert.equal(error.timeoutMs, 300);
      grandchildPid = Number(error.stdout.trim());
      return true;
    },
  );

  assert.ok(Number.isInteger(grandchildPid) && grandchildPid > 0);

  await delay(300);

  assert.throws(() => process.kill(grandchildPid, 0));
});
