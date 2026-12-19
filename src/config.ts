import { tmpdir } from 'node:os';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import type { Env, Inputs } from './lib/actions.ts';

export interface Config {
  workspace: string;
  /** Absolute repository directory, inside the workspace. */
  dir: string;
  files: string[];
  configFile: string;
  ignore: string[];
  shellcheck: boolean;
  /** Where downloaded tools are kept for the rest of the job. */
  toolDir: string;
}

export function readConfig(inputs: Inputs, env: Env): Config {
  const workspace = resolve(env['GITHUB_WORKSPACE'] || process.cwd());
  const dir = resolve(workspace, inputs.string('working-directory', '.'));
  const rel = relative(workspace, dir);
  if (rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) throw new Error(`working-directory must be inside the workspace: ${dir}`);
  const configFile = inputs.get('actionlint-config');
  return {
    workspace,
    dir,
    files: inputs.list('workflow-files'),
    configFile: configFile ? resolve(dir, configFile) : '',
    // Go regular expressions; actionlint reports invalid ones.
    ignore: inputs.list('actionlint-ignore'),
    shellcheck: inputs.boolean('actionlint-shellcheck', true),
    toolDir: env['RUNNER_TEMP'] || tmpdir(),
  };
}
