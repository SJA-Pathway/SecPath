# Support

Thanks for using SecPath. This page explains where to get help and how to report a problem without exposing credentials or target details.

## Before opening an issue

- Read the README and the checklist or script documentation for the tool you used.
- Note the SecPath version or commit, Node.js version, operating system and the command you ran.
- Reproduce the problem against a local or authorised test target where possible.
- Remove passwords, tokens, API keys, private hostnames, customer data and unredacted scan output.

## Where to ask

- Use GitHub Issues for reproducible bugs, unclear documentation and concrete feature requests.
- Use a pull request for a focused fix or documentation improvement.
- For a vulnerability in SecPath itself, use the repository security reporting route if available and avoid posting exploit details in a public issue.

## Details that help

For an auth auditing or API scanning problem, include the tool name, a sanitised request and response shape, the expected result and the actual result. For an encryption utility problem, include the algorithm and options used, with test data only. For a checklist problem, link the checklist item and explain the correction or source.

Only test systems you own or have explicit permission to assess, and say in the report that the example came from an authorised test environment.
