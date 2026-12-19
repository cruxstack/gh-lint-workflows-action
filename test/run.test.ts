import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, it } from 'node:test';
import type { Annotation, Log } from '../src/lib/actions.ts';
import type { Config } from '../src/config.ts';
import { run } from '../src/run.ts';
import { fakeActionlint } from './helpers/fake.ts';

function recorder() {
  const lines: string[] = [];
  const annotations: Annotation[] = [];
  const log: Log = {
    debug: () => {},
    info: (m) => lines.push(m),
    warning: (m) => lines.push(`warning: ${m}`),
    error: (m) => lines.push(`error: ${m}`),
    annotate: (a) => annotations.push(a),
    group: (name) => lines.push(`[${name}]`),
    endGroup: () => lines.push('[end]'),
  };
  return { log, lines, annotations };
}

const FINDING = { message: 'untrusted input', filepath: '.github/workflows/x.yml', line: 6, column: 23, end_column: 53, kind: 'expression' };

describe('run', () => {
  let root = '';
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  const config = (over: Partial<Config> = {}): Config => ({
    workspace: root,
    dir: join(root, 'repo'),
    files: [],
    configFile: '',
    ignore: [],
    shellcheck: true,
    toolDir: root,
    ...over,
  });

  it('annotates findings relative to the workspace and fails', async () => {
    root = mkdtempSync(join(tmpdir(), 'wf-'));
    const binary = fakeActionlint(join(root, 'repo'), [FINDING, { ...FINDING, filepath: '/elsewhere/y.yml', end_column: undefined }], { exit: 1, stderr: 'note' });
    const { log, lines, annotations } = recorder();
    const result = await run(config(), { log, env: {}, actionlint: async () => binary });

    assert.equal(result.failure, '2 issue(s) in workflows');
    assert.equal(result.outputs['issue-count'], 2);
    assert.deepEqual(annotations, [
      { level: 'error', title: 'actionlint: expression', message: 'untrusted input', file: 'repo/.github/workflows/x.yml', line: 6, col: 23, endColumn: 53 },
      { level: 'error', title: 'actionlint: expression', message: 'untrusted input', file: '/elsewhere/y.yml', line: 6, col: 23 },
    ]);
    assert.deepEqual(lines, [
      '[actionlint 1.7.12]',
      'note',
      'repo/.github/workflows/x.yml:6:23: untrusted input [expression]',
      '/elsewhere/y.yml:6:23: untrusted input [expression]',
      '2 issue(s)',
      '[end]',
    ]);
    assert.deepEqual(readFileSync(`${binary}.args`, 'utf8').trim().split('\n'), ['-format', '{{json .}}', '-no-color']);
  });

  it('passes options and succeeds without findings', async () => {
    root = mkdtempSync(join(tmpdir(), 'wf-'));
    const binary = fakeActionlint(root, []);
    const { log, lines } = recorder();
    const result = await run(config({ dir: root, files: ['a.yml'], configFile: '/c.yaml', ignore: ['SC2086', 'x y'], shellcheck: false }), {
      log,
      env: {},
      actionlint: async () => binary,
    });

    assert.deepEqual(result, { outputs: { 'issue-count': 0, issues: '[]' } });
    assert.ok(lines.includes('No issues'));
    assert.deepEqual(readFileSync(`${binary}.args`, 'utf8').trim().split('\n'), [
      '-format',
      '{{json .}}',
      '-no-color',
      '-config-file',
      '/c.yaml',
      '-ignore',
      'SC2086',
      '-ignore',
      'x y',
      '-shellcheck=',
      '--',
      'a.yml',
    ]);
  });

  it('fails when actionlint cannot run', async () => {
    root = mkdtempSync(join(tmpdir(), 'wf-'));
    const binary = fakeActionlint(root, 'x', { exit: 3, stderr: 'no project was found' });
    const { log, lines } = recorder();
    await assert.rejects(run(config({ dir: root }), { log, env: {}, actionlint: async () => binary }), /failed with 3: no project was found/);
    assert.equal(lines.at(-1), '[end]');
  });
});
