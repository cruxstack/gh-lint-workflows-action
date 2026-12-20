# gh-lint-workflows-action

Checks GitHub Actions workflows with [actionlint](https://github.com/rhysd/actionlint) and reports
every finding as an annotation on the pull request.

- actionlint is a pinned release whose SHA-256 is checked before it runs. It is downloaded into the
  job's temporary directory, never a cache shared with other jobs.
- Catches syntax and type errors, unknown inputs, bad expressions, untrusted input in scripts, and
  shellcheck findings in `run:` blocks.
- Reports, never rewrites: no comments are posted and no token is needed. actionlint and shellcheck
  don't see the action's inputs or the runner's `ACTIONS_*` tokens.
- No runtime dependencies.

## Usage

```yaml
on:
  pull_request:
  push:
    branches: [main]

permissions: {}

jobs:
  lint:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@<full-commit-sha> # v7.0.1
        with:
          persist-credentials: false

      - uses: cruxstack/gh-lint-workflows-action@<full-commit-sha> # v1.0.0
```

Pin the action to a full commit SHA. Release tags are immutable.

## Inputs

| Name | Default | Description |
|---|---|---|
| `working-directory` | `.` | Repository directory, relative to the workspace. |
| `workflow-files` | all | Workflow files to check, one per line. |
| `actionlint-config` | | actionlint config file, relative to the working directory. Defaults to `.github/actionlint.yaml` when present. |
| `actionlint-ignore` | | Go regular expressions of findings to ignore, one per line. |
| `actionlint-shellcheck` | `true` | Check `run:` scripts with shellcheck when it is installed. |

## Outputs

| Name | Description |
|---|---|
| `issue-count` | Number of findings. |
| `issues` | JSON array of `{message, file, line, column, endColumn, kind}`. |

## Behaviour

actionlint 1.7.12 runs for Linux x64, Linux arm64 and macOS arm64. Every finding is an error and
fails the step; outputs are set either way. shellcheck runs when it is on `PATH`, as on Ubuntu
runners. Configure self-hosted runner labels and other settings in `.github/actionlint.yaml`.

## Permissions

`contents: read`.

## Development

```sh
npm ci
npm test           # builds, then runs all tests offline
npm run coverage   # tests with coverage thresholds
```

Commit `dist/` together with source changes; CI fails when it is stale.

## License

Apache-2.0. See [LICENSE](LICENSE).

## Acknowledgements

Thanks to [rhysd/actionlint](https://github.com/rhysd/actionlint) and
[reviewdog/action-actionlint](https://github.com/reviewdog/action-actionlint), which inspired this
action.
