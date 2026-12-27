# Troubleshooting

This guide covers common problems when using SecPath security tooling, including auth auditing, API scanning, encryption utilities, and pentest checklists.

Only test systems that you own or have explicit permission to assess.

## A script does not start

Run the command from the repository root unless the script documentation says otherwise. Confirm that Node.js is installed and available on your `PATH`, then install project dependencies if the relevant script needs them. Check `package.json` for the available scripts and their exact names.

## Configuration values are not picked up

Compare your local environment file with `.env.example`. Confirm that variable names match exactly, that values do not contain accidental spaces or quotes, and that you restarted the process after changing them. Never commit a real `.env` file or share secrets in an issue.

## An API scan cannot reach the target

Confirm that the target URL is correct, reachable from your network, and authorised for testing. Check DNS, TLS certificate validity, proxy settings, and whether the target requires authentication. Try the same authorised endpoint with a simple HTTP client to separate network problems from scanner problems.

## Authentication checks give unexpected results

Confirm which account and role you are testing, and whether the session has expired. Clear stale cookies or tokens, sign in again through the normal flow, and repeat the check with one account at a time. Record the expected access level before treating a result as a finding.

## Encryption utilities reject input

Check that keys and encoded values are complete and in the format the utility expects. Watch for line breaks, missing padding, or values copied with surrounding whitespace. Test with a small non-sensitive example first, and never paste production keys or private data into a public issue.

## Tests fail locally

Install dependencies from a clean state, confirm your Node.js version, and run the failing test on its own to see the full error. Check whether the test needs local configuration or network access. If the failure also happens on an unchanged checkout, report it with the command and full output.

## Reporting a problem

Search existing issues before opening a new one. Include your operating system, Node.js version, the exact command, relevant configuration with secrets removed, the error output, and the result you expected. For a possible security vulnerability in SecPath itself, avoid posting exploit details or sensitive data publicly.
