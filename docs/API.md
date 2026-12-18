# CycaSoft ERP — CRM Lead Management API Documentation

## Authentication & Authorization
All API requests support role-based access control via the `x-user-role` request header:
- `Admin`: Full access including lead assignment, status/conversion/lost updates, follow-ups, export, and soft delete.
- `Sales Executive`: Read/create/update assigned leads, add follow-ups, export; restricted from soft delete (`403 Forbidden`).

Example header:
```http
x-user-role: Admin