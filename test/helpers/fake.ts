// A stand-in actionlint that records its arguments and prints a fixed report.
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function fakeActionlint(dir: string, report: unknown, { exit = 0, stderr = '' } = {}): string {
  mkdirSync(dir, { recursive: true });
  const path = join(dir, 'actionlint');
  const json = JSON.stringify(report).replaceAll("'", "'\\''");
  writeFileSync(
    path,
    `#!/bin/sh\nfor a in "$@"; do printf '%s\\n' "$a"; done > "$0.args"\n${stderr ? `echo '${stderr}' >&2\n` : ''}printf '%s' '${json}'\nexit ${exit}\n`,
  );
  chmodSync(path, 0o755);
  return path;
}
