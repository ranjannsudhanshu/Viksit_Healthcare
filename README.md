[![CI](https://github.com/ranjannsudhanshu/Viksit_Healthcare/actions/workflows/ci.yml/badge.svg)](https://github.com/ranjannsudhanshu/Viksit_Healthcare/actions/workflows/ci.yml)

# Viksit Healthcare Technologies — PostgreSQL Development Build

This is a development build with Neon-compatible PostgreSQL persistence. It is **not approved for real patient care or production deployment**.

## Windows setup
1. Install Node.js LTS.
2. Open this folder in VS Code.
3. In the backend terminal:
   ```powershell
   cd backend
   copy .env.example .env
   ```
   Set `DATABASE_URL`, `ADMIN_LOGIN_ID`, and a new strong `ADMIN_PASSWORD` in `backend/.env`. Create a free PostgreSQL project at https://neon.tech/ and copy its pooled connection string. Keep it private.
   ```powershell
   npm.cmd install
   node server.js
   ```
4. In a second terminal:
   ```powershell
   cd frontend
   npm.cmd install
   npm.cmd run dev
   ```
5. Open the Vite URL shown in the terminal (normally http://localhost:5173).
6. Backend health check: http://localhost:5000/api/health

Keep both terminals running.

## Current included functionality
- Refreshed responsive public landing page with Home, About, Services, portal login and Contact.
- Patient self-registration API, unique Patient ID and password hashing using Node.js `scrypt`.
- Login for Patient, Doctor and Hospital Admin; session token stored in sessionStorage.
- Initial admin account is bootstrapped from `backend/.env`.
- Admin-only doctor account creation API and an admin UI form; doctor login ID is the configured username.
- Authenticated API gate and a basic role access matrix for operational APIs.
- Existing appointment booking, doctor dashboard/prescription, bed management and blood-bank modules from the source project.
- Module data is stored in PostgreSQL JSONB records. Legacy JSON files are imported once when a database key is first created.
- Pharmacy inventory and recorded sales; pharmacy sales create paid revenue records.
- Ambulance request form and admin manual assignment/status updates; no GPS tracking.
- Finance ledger for explicitly recorded payments and expenses; unpaid transactions are excluded from revenue.
- Admin overview cards for patient/doctor/appointment/bed counts, ambulance requests, pharmacy stock and finance totals.
- Change-password API requiring the current password.
- Password recovery using date of birth plus a one-time Secret Recovery Key; no email OTP.

## Important limitations / not yet complete
This build has not passed a complete frontend production build or end-to-end integration test in this environment. Backend JavaScript syntax check passed, but that alone does not prove the whole system works.
- The current API stores module documents in PostgreSQL JSONB to preserve existing response shapes. It is not yet a fully normalized clinical database; ownership controls and transaction workflows still require further testing.
- Role restrictions are basic. Patient records are not yet fully isolated by ownership across all endpoints; doctors are not yet restricted to only their assigned patients. Do not enter real patient data.
- The existing Admin/Doctor/Patient dashboards were inherited and not fully redesigned or comprehensively tested against every new API.
- Appointment payments are not automatically collected or reconciled. Admin must record verified receipts manually; no payment gateway is connected.
- No automated appointment QR/PDF receipt is implemented in this build.
- Password recovery uses DOB + Secret Recovery Key. Patient registration displays a generated key once; doctor account creation displays a generated key once for the admin to hand over securely. Configure `ADMIN_DOB` and `ADMIN_RECOVERY_KEY` in `.env` for admin recovery. Keep recovery keys private and store them securely. DOB is personal information and is not sufficient by itself; both factors are required.
- Pharmacy stock and sales are basic local records, not a regulated dispensing workflow.
- Ambulance requests and assignment are manual; there is no GPS, dispatch integration or emergency response guarantee.
- Expense/revenue totals are ledger summaries, not audited accounts, tax reports or verified profit statements.
- No QR Emergency Card, AI diagnosis, AI prescription assistant or lab-test module is included, per the requested exclusions.
- No hospital registration/accreditation or clinical claims are made.

## Automated quality checks

GitHub Actions checks the frontend production build and backend JavaScript syntax on pushes and pull requests. A passing CI check does not establish clinical safety, complete authorization, privacy compliance, or production readiness. Do not use real patient data.

Dependabot is configured to check frontend and backend npm dependencies weekly.

## Admin account
Configure `ADMIN_LOGIN_ID` and `ADMIN_PASSWORD` in `backend/.env`. The account is created if it does not already exist. If an admin user already exists in `backend/data/users.json`, changing the `.env` value will not automatically reset that user's password.

## Hospital contact details shown in the website
Bathinda, Punjab, India  · ranjansudhashu734@gmail.com


## Appointment PDF and QR receipt

- After a successful patient appointment booking, the receipt is shown with booking ID, token number, patient/doctor details, date, time, status and consultation fee.
- The QR code encodes only the appointment reference (not patient medical details). The QR image is generated by QRServer, so an internet connection is required for the QR image to load.
- Select **Download / Print PDF** on the receipt. In the browser print dialog choose **Save as PDF** to save a PDF copy.
- Open **Appointment History → View / Print Receipt** to reopen a previous booking receipt and print it again.
- A receipt confirms the appointment booking; it does not confirm that a consultation fee has been paid.

## Technology Stack

### Frontend

- **React 19** for component-based pages and state management
- **React DOM 19** for browser rendering
- **Vite 8** for development, hot module replacement, lint integration, and production builds
- **JavaScript ES modules** for application code
- **CSS** for the public website and three role-specific dashboard areas
- **Browser Fetch API** for REST communication
- **sessionStorage** for the current bearer token and basic authenticated-user data
- **Browser print dialog** for appointment receipts and saving a receipt as PDF
- **Google Fonts** for DM Sans and Manrope typography

### Backend

- **Node.js** runtime
- **Express 5** REST server
- **CommonJS** module format
- **Node.js `crypto`** for password and recovery-key hashing, random IDs, and bearer tokens
- **Node.js `fs` and `path`** for JSON persistence and server file paths
- **Manual CORS headers** for local frontend/backend communication

### Development and tooling

- npm for dependencies and scripts
- ESLint 10 with React Hooks and React Refresh rules
- Vite React plugin
- VS Code or another Node.js-compatible editor

## System Architecture

```text
Browser / React application
  |-- Public website
  |-- Patient dashboard
  |-- Doctor dashboard
  `-- Administrator and operations dashboards
             |
             | HTTP, JSON, and Bearer token
             v
Express REST API
  |-- Authentication and role middleware
  |-- Doctors and appointment scheduling
  |-- Beds and blood-bank stock
  |-- Ambulance requests
  |-- Pharmacy inventory and sales
  `-- Finance and dashboard summaries
             |
             v
Neon PostgreSQL (`app_state` JSONB table)
```

Default URLs are `http://localhost:5173` for Vite and `http://localhost:5000` for Express. The frontend API base is `http://localhost:5000/api`.

## Implemented Project Scope

The project provides a public healthcare website and role-based demonstration workflows:

- Patient registration, login, recovery, appointments, and appointment history
- Doctor login, assigned appointment review, status changes, diagnosis, and prescriptions
- Administrator doctor, bed, appointment, blood-stock, pharmacy, ambulance, and finance management
- 40 initialized general beds and 10 initialized ICU beds
- Eight standard blood groups
- Appointment receipts generated and printed through the browser
- Local pharmacy inventory and sales records
- Basic paid/unpaid finance information
# Viksit_Healthcare
# Viksit_Healthcare


## Free PostgreSQL setup (Neon)

1. Create a free project at https://neon.tech/.
2. Copy the pooled PostgreSQL connection string.
3. Put it in `backend/.env` as `DATABASE_URL`. Never commit or send this secret.
4. Set `ADMIN_LOGIN_ID` and a unique `ADMIN_PASSWORD`.
5. Run `cd backend`, `npm install`, then `npm start`.
6. Check `http://localhost:5000/api/health`; database status should be `connected`.

On first startup, local JSON files are imported only for database keys that do not yet exist. PostgreSQL then becomes the source of truth. Back up your old `backend/data` folder before updating your local checkout.

## Security notice

An earlier commit contains `backend/data/users.json` with account-related personal data and password/recovery hashes. Removing the file from the latest commit does not erase older Git history. Treat those credentials as exposed: change passwords and recovery keys and never reuse old secrets. Git history rewriting is not included in this update because it changes existing commit history. Do not use this development project for real patient records.
