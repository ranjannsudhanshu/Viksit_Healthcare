# Viksit Healthcare

[![CI](https://github.com/ranjannsudhanshu/Viksit_Healthcare/actions/workflows/ci.yml/badge.svg)](https://github.com/ranjannsudhanshu/Viksit_Healthcare/actions/workflows/ci.yml)

Viksit Healthcare is a learning and development project that demonstrates a healthcare portal with patient, doctor, and administrator workflows. It combines a React frontend with an Express API and PostgreSQL persistence.

> **Development build only:** This project has not been validated for production or clinical use. Use synthetic/demo information only. Do not enter real patient information or rely on it for medical decisions.

## Contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Requirements](#requirements)
- [Local setup](#local-setup)
- [Environment configuration](#environment-configuration)
- [Quality checks](#quality-checks)
- [Known limitations](#known-limitations)
- [Security](#security)
- [Project structure](#project-structure)

## Features

### Public website
- Responsive landing page with Home, About, Services, portal login, and Contact sections.
- Separate login flows for patients, doctors, and hospital administrators.

### Patient workflows
- Patient self-registration and generated Patient ID.
- Login, password recovery, and change-password flows.
- Appointment booking and appointment history.
- Appointment receipt with booking reference, token, appointment details, and print/save-as-PDF support.
- Ambulance request submission.

### Doctor workflows
- Doctor login and appointment review.
- Appointment status updates, diagnosis, and prescription workflows.

### Administrator and operations workflows
- Admin-managed doctor account creation.
- Dashboard overview for patients, doctors, appointments, beds, ambulance requests, pharmacy, and finance.
- Bed management and blood-bank stock records.
- Pharmacy inventory and sales records.
- Manual ambulance assignment and status updates.
- Finance ledger for recorded payments and expenses.

Feature availability and access controls are subject to the limitations listed below.

## Technology stack

| Area | Technologies |
|---|---|
| Frontend | React 19, React DOM 19, Vite 8, JavaScript, CSS |
| Backend | Node.js, Express 5, CommonJS |
| Database | PostgreSQL, `pg` driver, JSONB application-state records |
| Authentication | Bearer-token API flow, Node.js crypto password hashing |
| Development | npm, ESLint, GitHub Actions |

## Architecture

```text
Browser
  └── React + Vite frontend
        │ HTTP / JSON / Bearer token
        ▼
     Express REST API
        ├── Authentication and role middleware
        ├── Patient and doctor workflows
        ├── Appointments and receipts
        ├── Beds and blood-bank records
        ├── Ambulance requests
        ├── Pharmacy inventory and sales
        └── Finance and dashboard summaries
                │
                ▼
          PostgreSQL
          (JSONB app-state records)
```

The backend uses PostgreSQL for application-state persistence. On initial setup, supported legacy JSON data can be imported when the corresponding database key is not already present. Back up existing local data before changing database configuration.

## Requirements

- Node.js LTS (with npm)
- PostgreSQL database; a Neon PostgreSQL project can be used
- Git and a terminal
- VS Code or another code editor

## Local setup

### 1. Clone the repository

```bash
git clone https://github.com/ranjannsudhanshu/Viksit_Healthcare.git
cd Viksit_Healthcare
```

### 2. Configure the backend

Windows Command Prompt:

```cmd
cd backend
copy .env.example .env
npm install
```

Edit `backend/.env` and provide the required database and administrator configuration. See [Environment configuration](#environment-configuration).

Start the API:

```cmd
npm start
```

The backend normally listens at `http://localhost:5000`.

### 3. Configure and start the frontend

Open a second terminal from the repository root:

```cmd
cd frontend
npm install
npm run dev
```

Open the Vite development URL printed in the terminal (normally `http://localhost:5173`).

Keep both frontend and backend terminals running while testing locally.

### 4. Verify the backend

Open:

```text
http://localhost:5000/api/health
```

Confirm that the API responds and that the database connection is healthy before testing database-backed workflows.

## Environment configuration

The backend reads private configuration from `backend/.env`. Start with the tracked `backend/.env.example` and configure the variables documented there, including:

- `DATABASE_URL` — PostgreSQL connection string.
- `ADMIN_LOGIN_ID` — initial administrator login ID.
- `ADMIN_PASSWORD` — unique, strong administrator password.
- `ADMIN_DOB` and `ADMIN_RECOVERY_KEY` — administrator recovery configuration, if using the recovery flow.

Use a PostgreSQL provider such as [Neon](https://neon.tech/) if you do not already have a database. Use the provider's recommended connection string.

**Never commit `.env` files, database URLs, passwords, tokens, recovery keys, or real user data.** Keep secrets out of screenshots, issues, and chat messages. If a secret is exposed, rotate it immediately.

## Quality checks

GitHub Actions is configured to run the frontend production build and backend JavaScript syntax checks on pushes and pull requests. Dependabot is configured for scheduled npm dependency updates.

A passing CI workflow is a basic code-quality signal only. It does not prove that all workflows, authorization rules, data handling, or clinical safety requirements are correct.

## Known limitations

- This is an experimental development build and has not completed comprehensive end-to-end, security, privacy, or clinical validation.
- Application data is stored in PostgreSQL JSONB records; this is not yet a fully normalized clinical database.
- Patient ownership isolation and doctor-to-patient authorization require further review and testing across all endpoints.
- Existing dashboards and inherited workflows may not be fully tested against every backend change.
- Appointment payments are not automatically collected or reconciled. Verified receipts must be recorded manually; no payment gateway is connected.
- Ambulance requests and assignment are manual. There is no GPS tracking, dispatch integration, or emergency-response guarantee.
- Pharmacy inventory and sales are demonstration-level records, not a regulated dispensing workflow.
- Finance totals are ledger summaries, not audited accounts, tax reports, or verified profit statements.
- Appointment QR codes encode the appointment reference only. The QR image is loaded from an external QR service and requires internet access.
- A receipt confirms an appointment booking; it does not prove that a consultation fee has been paid.
- No AI diagnosis, AI prescription assistant, lab-test module, or QR emergency card is included.

Do not use this software to provide medical care, make clinical decisions, or store real patient records.

## Security

Read [SECURITY.md](SECURITY.md) for the security policy and vulnerability-reporting guidance.

The repository history may contain older sensitive account-related data even if a file is absent from the latest revision. Treat any previously committed credentials or recovery material as exposed: rotate them, do not reuse them, and review repository history before any public or production use.

## Project structure

```text
Viksit_Healthcare/
├── .github/
│   ├── workflows/ci.yml
│   └── dependabot.yml
├── backend/
│   ├── db/
│   ├── data/
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
├── README.md
└── SECURITY.md
```

## Project status

This repository is intended for learning, demonstration, and continued development. Production readiness would require, at minimum, a formal security review, complete authorization and patient-data isolation, secure operational monitoring, tested backups and recovery, privacy/legal review, and clinical safety validation.
