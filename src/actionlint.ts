// actionlint: the pinned release and its JSON report.
import type { Asset, Platform } from './lib/tool.ts';

export const ACTIONLINT_VERSION = '1.7.12';

const asset = (platform: string, sha256: string): Asset => ({
  url: `https://github.com/rhysd/actionlint/releases/download/v${ACTIONLINT_VERSION}/actionlint_${ACTIONLINT_VERSION}_${platform}.tar.gz`,
  sha256,
  entry: 'actionlint',
});

/** SHA-256 digests from the release's checksums file. */
export const ACTIONLINT_ASSETS: Partial<Record<Platform, Asset>> = {
  'linux-x64': asset('linux_amd64', '8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8'),
  'linux-arm64': asset('linux_arm64', '325e971b6ba9bfa504672e29be93c24981eeb1c07576d730e9f7c8805afff0c6'),
  'darwin-arm64': asset('darwin_arm64', 'aba9ced2dee8d27fecca3dc7feb1a7f9a52caefa1eb46f3271ea66b6e0e6953f'),
};

export interface Finding {
  message: string;
  file: string;
  line: number;
  column: number;
  endColumn?: number;
  kind: string;
}

interface ActionlintJson {
  message?: string;
  filepath?: string;
  line?: number;
  column?: number;
  end_column?: number;
  kind?: string;
}

/** Parses `-format '{{json .}}'` output, which is one JSON array. */
export function parseActionlint(text: string): Finding[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  let report: unknown;
  try {
    report = JSON.parse(trimmed);
  } catch {
    throw new Error(`actionlint printed no JSON: ${trimmed.slice(0, 500)}`);
  }
  if (!Array.isArray(report)) throw new Error('actionlint printed an unexpected report');
  return (report as ActionlintJson[]).map((e) => ({
    message: e.message ?? '',
    file: e.filepath ?? '',
    line: e.line ?? 1,
    column: e.column ?? 1,
    ...(e.end_column ? { endColumn: e.end_column } : {}),
    kind: e.kind ?? 'error',
  }));
}
