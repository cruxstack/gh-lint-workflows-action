import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { describe, it } from 'node:test';
import { Inputs } from '../src/lib/actions.ts';
import { readConfig } from '../src/config.ts';

const read = (inputs: Record<string, string> = {}, env: Record<string, string> = {}) =>
  readConfig(new Inputs(Object.fromEntries(Object.entries(inputs).map(([k, v]) => [`INPUT_${k.toUpperCase()}`, v]))), { GITHUB_WORKSPACE: '/w', ...env });

describe('readConfig', () => {
  it('applies defaults', () => {
    assert.deepEqual(read({}, { RUNNER_TEMP: '/temp' }), {
      workspace: '/w',
      dir: '/w',
      files: [],
      configFile: '',
      ignore: [],
      shellcheck: true,
      toolDir: '/temp',
    });
    assert.equal(read().toolDir, tmpdir());
  });

  it('reads every input', () => {
    const config = read({
      'working-directory': 'repo',
      'workflow-files': '.github/workflows/ci.yaml\n.github/workflows/release.yaml\n',
      'actionlint-config': '.github/actionlint.yaml',
      'actionlint-ignore': 'SC2086\n(?i)label ".+" is unknown',
      'actionlint-shellcheck': 'false',
    });
    assert.equal(config.dir, '/w/repo');
    assert.deepEqual(config.files, ['.github/workflows/ci.yaml', '.github/workflows/release.yaml']);
    assert.equal(config.configFile, '/w/repo/.github/actionlint.yaml');
    assert.deepEqual(config.ignore, ['SC2086', '(?i)label ".+" is unknown']);
    assert.equal(config.shellcheck, false);
  });

  it('rejects bad values', () => {
    assert.throws(() => read({ 'working-directory': '..' }), /must be inside the workspace/);
    assert.throws(() => read({ 'actionlint-shellcheck': 'yes' }), /must be 'true' or 'false'/);
  });
});
