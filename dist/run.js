import { relative, resolve, sep } from 'node:path';
import { exec } from './lib/exec.js';
import { install, pickAsset } from './lib/tool.js';
import { ACTIONLINT_ASSETS, ACTIONLINT_VERSION, parseActionlint } from './actionlint.js';
const installActionlint = (config) => install(pickAsset(ACTIONLINT_ASSETS, `${process.platform}-${process.arch}`, 'actionlint'), {
    dir: config.toolDir,
});
function toWorkspace(config, file) {
    const rel = relative(config.workspace, resolve(config.dir, file));
    return rel.startsWith(`..${sep}`) ? file : rel.split(sep).join('/');
}
export async function run(config, { log, env, actionlint = installActionlint }) {
    const binary = await actionlint(config);
    const args = [
        '-format',
        '{{json .}}',
        '-no-color',
        ...(config.configFile ? ['-config-file', config.configFile] : []),
        ...config.ignore.flatMap((pattern) => ['-ignore', pattern]),
        ...(config.shellcheck ? [] : ['-shellcheck=']),
        ...(config.files.length ? ['--', ...config.files] : []),
    ];
    log.group(`actionlint ${ACTIONLINT_VERSION}`);
    let issues;
    try {
        const { stdout, stderr } = await exec(binary, args, { cwd: config.dir, env, okCodes: [0, 1] });
        issues = parseActionlint(stdout).map((f) => ({ ...f, file: toWorkspace(config, f.file) }));
        if (stderr.trim())
            log.info(stderr.trim());
        for (const i of issues)
            log.info(`${i.file}:${i.line}:${i.column}: ${i.message} [${i.kind}]`);
        log.info(issues.length ? `${issues.length} issue(s)` : 'No issues');
    }
    finally {
        log.endGroup();
    }
    for (const i of issues) {
        log.annotate({
            level: 'error',
            title: `actionlint: ${i.kind}`,
            message: i.message,
            file: i.file,
            line: i.line,
            col: i.column,
            ...(i.endColumn ? { endColumn: i.endColumn } : {}),
        });
    }
    return {
        outputs: { 'issue-count': issues.length, issues: JSON.stringify(issues) },
        ...(issues.length ? { failure: `${issues.length} issue(s) in workflows` } : {}),
    };
}
