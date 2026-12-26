# Contributing to SecPath

Thanks for helping with SecPath. Contributing is free and open to everyone. The tools run in your browser, and the library in `lib/` is plain ES modules with tests in `test/`.

Please also read the [Code of Conduct](CODE_OF_CONDUCT.md) before you take part.

## Before you start

1. Pick an open task from the task board or the GitHub issues.
2. Check that no open pull request already covers the same task.
3. Comment on the issue to claim it, so two people do not do the same work.

## Local setup

You need Node 20 or newer. There are no runtime dependencies to install for the library and its tests.

```bash
git clone https://github.com/SJA-Pathway/SecPath.git
cd SecPath
npm test
npm run verify
```

## Branch naming

Fork the repository, then create a branch in your fork named after the task:

```text
feat/<task-id>-short-name
```

For example, `feat/sec-090-contributing`. Documentation only branches can use `docs/<task-id>-short-name`.

## Making your change

- Keep the pull request focused on one task.
- Put shared logic in `lib/` as plain ES modules, and add or update tests in `test/` when behaviour changes.
- Set the task `status` to `done` in `tasks.json` in the same pull request. If you change any task text, also run `npm run issues` so `issues.json` stays in sync.
- Update the README or other docs when your change is user facing.

## Security house rules

- Use fictional sample data in examples, tests, checklists, and templates. Never add real secrets, tokens, passwords, private keys, or customer data.
- Only test systems you own or have clear written permission to test. Examples should make that scope plain to the reader.
- Do not add hosted CI workflow files. Verification is local on purpose, so run `npm test` and `npm run verify` on your own machine and report the result in the pull request.
- If you find a security problem in SecPath itself, do not post exploit details in a public issue. Open an issue that says you have a security report and ask a maintainer for a private way to share it.

## Opening a pull request

1. Push your branch to your fork.
2. Open a pull request against `main` in `SJA-Pathway/SecPath`.
3. Link the issue, for example with `Closes #90`, and name the task id in the description.
4. Explain what changed, which local checks you ran, and anything a reviewer should look at closely.
5. Respond to review feedback with follow up commits on the same branch.

## Getting help

If a task is unclear, ask on the issue before you build the wrong thing. Small, well tested changes are easier to review and merge than large ones.

SecPath is defensive only. Contributions should help people find and fix weaknesses in systems they are authorised to test, not attack systems they do not own.

