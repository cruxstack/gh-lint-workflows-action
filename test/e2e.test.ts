import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runAction } from './helpers/action.ts';

describe('action', () => {
  it('fails on bad input', async () => {
    const result = await runAction({ 'actionlint-shellcheck': 'maybe' });
    assert.equal(result.code, 1);
    assert.match(result.stdout, /::error::input 'actionlint-shellcheck' must be 'true' or 'false', got 'maybe'/);
    assert.deepEqual(result.outputs, {});
  });
});
