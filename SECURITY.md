# Security Policy

## Project security status

Viksit Healthcare is an experimental learning and development project. It is **not approved for production, clinical use, or the storage or processing of real patient information**.

The application has not completed a comprehensive security, privacy, authorization, or clinical safety assessment. Access-control gaps and incomplete patient-record ownership isolation may remain. Use synthetic demonstration data only.

## Supported versions

Security fixes, when made, are intended for the current `main` branch. There are no formal release branches or guaranteed support windows at this stage.

## Reporting a vulnerability

Please do not disclose vulnerabilities publicly before they can be reviewed.

If GitHub's private vulnerability reporting is enabled for this repository, use **Security → Report a vulnerability**. Otherwise, contact the repository maintainer privately through the contact method listed on the maintainer's GitHub profile.

When reporting, include:
- A concise description of the issue and its potential impact.
- The affected component, endpoint, or file.
- Safe, reproducible steps using synthetic accounts and data.
- Any suggested mitigation, if known.

Do not include patient information, passwords, access tokens, database URLs, recovery keys, private logs, or other secrets in a report.

## Security guidance for contributors and users

- Never commit `.env` files, credentials, tokens, database connection strings, or recovery keys.
- Use strong, unique administrator credentials and rotate any secret that may have been exposed.
- Do not expose the development server directly to the public internet.
- Do not use real patient records, diagnoses, prescriptions, or personal contact information.
- Do not rely on the application for diagnosis, treatment, emergency dispatch, or other clinical decisions.
- Keep dependencies updated and review automated security alerts.
- Use synthetic data when testing, demonstrating, or sharing screenshots.

## Before production use

A production deployment would require, at minimum:
- Independent security testing and remediation.
- Complete server-side role and ownership authorization on every relevant endpoint.
- Strong patient-data isolation and secure handling of sensitive information.
- Secure session/token lifecycle management, rate limiting, and audit logging.
- Encrypted transport, secure secret management, tested backups, and recovery procedures.
- Privacy, legal, regulatory, and clinical safety review appropriate to the deployment jurisdiction.

## Previously committed information

Removing a sensitive file from the latest commit does not remove it from Git history. If credentials, recovery material, or personal information were ever committed, treat them as exposed. Rotate affected secrets immediately, review access, and assess whether repository-history cleanup and notification are required.
