import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ACTIONLINT_ASSETS, ACTIONLINT_VERSION, parseActionlint } from '../src/actionlint.ts';

describe('ACTIONLINT_ASSETS', () => {
  it('pins every build to the release and a SHA-256 digest', () => {
    assert.deepEqual(Object.keys(ACTIONLINT_ASSETS).sort(), ['darwin-arm64', 'linux-arm64', 'linux-x64']);
    for (const asset of Object.values(ACTIONLINT_ASSETS)) {
      const v = ACTIONLINT_VERSION.replaceAll('.', '\\.');
      assert.match(asset!.url, new RegExp(`^https://github\\.com/rhysd/actionlint/releases/download/v${v}/actionlint_${v}_\\w+\\.tar\\.gz$`));
      assert.match(asset!.sha256, /^[0-9a-f]{64}$/);
      assert.equal(asset!.entry, 'actionlint');
    }
  });
});

describe('parseActionlint', () => {
  it('reads findings', () => {
    const text = JSON.stringify([
      { message: 'untrusted', filepath: '.github/workflows/x.yml', line: 6, column: 23, end_column: 53, kind: 'expression', snippet: '...' },
      {},
    ]);
    assert.deepEqual(parseActionlint(`${text}\n`), [
      { message: 'untrusted', file: '.github/workflows/x.yml', line: 6, column: 23, endColumn: 53, kind: 'expression' },
      { message: '', file: '', line: 1, column: 1, kind: 'error' },
    ]);
  });

  it('accepts empty output and rejects anything else', () => {
    assert.deepEqual(parseActionlint('[]\n'), []);
    assert.deepEqual(parseActionlint(''), []);
    assert.throws(() => parseActionlint('boom'), /actionlint printed no JSON: boom/);
    assert.throws(() => parseActionlint('{}'), /unexpected report/);
  });
});
