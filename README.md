# CycaSoft ERP — CRM Lead Management Module

## Overview
Production-ready **CRM Lead Management** module for **CycaSoft ERP**, built to match the existing ERP layout, header, sidebar, colors, table design, KPI cards, and common components without altering shared ERP UI.

## Tech Stack
- **Frontend:** React.js (Vite)
- **Backend:** Node.js, Express.js
- **Database:** MySQL (`crm_*` schema via `crm_lead_management.sql`; note: deliverables use MySQL)

## Folder Structure
- `crm-backend/` — Express REST API, validation, audit logging, CSV export, `.env.example`
- `crm-frontend/` — React UI components, modals, filters, KPI summary, role toggle
- `database/crm_lead_management.sql` — Schema, master tables (`sources`, `statuses`, `priorities`, `lost reasons`), foreign keys, and indexes
- `docs/API.md` — Endpoint specifications, headers, and error codes
- `README.md` — Setup and verification guide

## Environment Setup
1. Import `database/crm_lead_management.sql` into MySQL.
2. Copy `crm-backend/.env.example` to `crm-backend/.env` and configure DB host, port, user, password, and database name.

## Run Locally
1. Backend:
   ```bash
   cd crm-backend
   npm install
   node server.js