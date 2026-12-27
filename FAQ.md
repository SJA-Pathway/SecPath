# Frequently asked questions

## What is SecPath?

SecPath is a collection of practical security tooling, including auth auditing, API scanning, encryption utilities, and pentest checklists.

## Can I run these tools against any system?

Only test systems you own or have clear written permission to test. Security tooling can trigger alerts, lock accounts, or disrupt services if it is used carelessly.

## Where should I start?

Start with the README, then the checklists folder for guided reviews. The lib and scripts folders contain the supporting code, and the test folder shows expected behaviour.

## How do I configure a run?

Copy the example environment file to your local environment file and set your own values. Never commit real tokens, passwords, or target credentials.

## What should I do with scan results?

Treat results as leads, not proof. Confirm each finding manually, record the evidence safely, and remove sensitive data before sharing a report.

## What should I include in a bug report?

Include the tool or checklist name, your operating system, the command you ran, and the error output. Do not include credentials, private target details, or unredacted scan data.

## Where can I get help?

Search existing issues first. For a possible vulnerability in SecPath itself, avoid posting exploit details publicly until maintainers have had a chance to respond.
