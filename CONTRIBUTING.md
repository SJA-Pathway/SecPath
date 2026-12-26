# Contributing to SecPath

Thanks for contributing. SecPath is a defensive security toolkit: checklists, a small library and scripts that help people harden their own systems. This guide expands the five steps in the [README](README.md). If anything here disagrees with the README, the README wins and this file needs a fix.

By contributing you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## House rule: defensive only

This is the most important rule in the project.

- Contributions must help people protect systems they own or are authorised to test.
- Do not add exploit code, payloads, credential attacks, bypass techniques or instructions for attacking third parties.
- Detection, hardening, auditing, secure configuration and incident response guidance are in scope.
- Examples use fictional data and placeholder hosts such as `example.com`. Never include real credentials, tokens, private keys or data from a real system, even a test one.
- If a change could be used both ways, explain the defensive use in the pull request and expect questions. When in doubt, ask in the issue first.

Pull requests that break this rule will be closed, however well written they are.

## The five steps

1. **Claim a task.** Comment on the issue with the task id, for example `Claiming SEC-090`, and a short note on your approach. One task per pull request.
2. **Branch.** Create a branch named `feat/<task-id>-<short-slug>`, for example `feat/sec-090-contributing`. Use `fix/` for bug fixes and `docs/` for documentation only changes.
3. **Build the smallest complete change.** Match the style of the files around yours, and keep the defensive only rule in mind from the first line.
4. **Verify locally.** Run the test suite and paste the real result into your pull request, including failures.
5. **Open the pull request.** Link the issue, explain what changed and why, and mark the task `done` in `tasks.json` in the same pull request.

## Setup

You need Node.js 20 or newer. There are no runtime dependencies to install for the library and tests.

```bash
git clone https://github.com/SJA-Pathway/SecPath.git
cd SecPath
npm test
```

Copy `.env.example` to `.env` if a script you are working on needs configuration, and fill in your own values. Never commit `.env`.

If the tests fail on a clean checkout, that is a bug. Open an issue with your Node version and the full output before starting your change.

## Branch naming

```text
feat/<task-id>-<short-slug>    new checklists, library features
fix/<task-id>-<short-slug>     bug fixes
docs/<task-id>-<short-slug>    documentation only
```

Examples: `feat/sec-090-contributing`, `fix/sec-041-checklist-wording`. Keep the slug short and lowercase, with hyphens between words.

## Claiming a task

Tasks live in `tasks.json` and are mirrored as issues. To claim one:

1. Check the task status is open and nobody else has claimed the issue.
2. Comment on the issue claiming it, with your approach in one or two sentences.
3. Work on a branch named as above.
4. In your pull request, set that task's `status` to `done` in `tasks.json`. Do not change other tasks' statuses.

If you claimed a task and cannot finish it, comment on the issue so somebody else can pick it up.

## Tests

- Run the full test suite before pushing, and again after resolving review comments.
- Add or update tests for any behaviour change in `lib/` or `scripts/`.
- Checklist and documentation changes should still pass the suite, which checks repository metadata stays consistent.
- Paste the real test output into the pull request. If you cannot run the tests, say so plainly and explain why.

## Pull requests

- One task per pull request, linked to its issue.
- Describe what changed, why, and how you verified it.
- State the defensive use of anything security related.
- Note anything you did not test or deliberately left out.
- Never include secrets or screenshots containing them.

## Reporting a security problem

If you find a vulnerability in SecPath itself, do not open a public issue with exploit details. Contact the maintainers privately through the repository's security reporting route, with a description, affected version and steps to reproduce using fictional data.

## Questions

Ask in the issue thread for the task you are working on, with what you tried and the exact error. That keeps the answer where the next contributor will find it.
