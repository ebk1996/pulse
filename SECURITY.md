# Security Policy

## Supported versions
Security fixes are prioritized for the default branch and the latest published release.

## Reporting a vulnerability
Please do not open a public issue containing exploit details, credentials, tokens, personal data or proof-of-concept payloads. Use GitHub's private vulnerability reporting / Security Advisories for this repository when available. If private reporting is unavailable, contact the repository owner privately through GitHub.

## Secret handling
- Never commit API keys, access tokens, passwords, signing keys, private certificates, production database URLs or customer data.
- Use repository or environment secrets for CI credentials and least-privilege tokens.
- Revoke and rotate any credential that may have entered Git history; deleting a file or rewriting a branch does not make an exposed credential safe.
- Keep production credentials separate from development and preview environments.

## Change and release safety
- Keep the default branch protected in GitHub repository settings.
- Require pull requests and successful CI/security checks before merging.
- Disable force pushes and branch deletion on the default branch.
- Review dependency updates and pin high-risk build/deployment actions to verified versions or commit SHAs.
- Publish release artifacts with checksums and preserve build provenance where practical.

This file documents the security process; enforcement depends on the repository's GitHub settings.
