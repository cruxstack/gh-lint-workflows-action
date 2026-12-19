import { tmpdir } from 'node:os';
import { isAbsolute, relative, resolve, sep } from 'node:path';
export function readConfig(inputs, env) {
    const workspace = resolve(env['GITHUB_WORKSPACE'] || process.cwd());
    const dir = resolve(workspace, inputs.string('working-directory', '.'));
    const rel = relative(workspace, dir);
    if (rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel))
        throw new Error(`working-directory must be inside the workspace: ${dir}`);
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
