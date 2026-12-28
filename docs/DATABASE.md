# SanwariyaStudio — Database Documentation

## Schema Overview

The app uses PostgreSQL with Supabase. All tables are protected by Row Level Security (RLS).

### Tables

| Table | Purpose |
|-------|---------|
| admin_users | Internal admin user reference (auth handled by Supabase Auth) |
| company_settings | Single-row company profile and app settings |
| projects | Work projects with private and public fields |
| clients | Client directory |
| services | Services offered (can be public or private) |
| team_members | Team directory |
| tasks | To-dos and reminders |
| transactions | Income and expense records |
| invoices | Invoice records |
| invoice_items | Line items for invoices |
| documents | File storage metadata (files stored in Supabase Storage) |
| notes | Private notes and ideas |
| enquiries | Public enquiry submissions |
| activity_logs | Audit log of user actions |

### Public-Safe Views

| View | Purpose |
|------|---------|
| public_portfolio_projects | Publicly visible project data only |
| public_company_profile | Publicly visible company data only |

These views are exposed to the `anon` role so public visitors can read them without signing in.

---

## Security Model

### Authentication
- Only one admin user can sign in: `admin@sanwariyastudio.local`.
- Public registration is disabled.
- The app uses Supabase Auth with secure session storage.

### Row Level Security (RLS)
- All tables have RLS enabled.
- The `is_admin()` function checks if the current authenticated user is the admin.
- Policies grant full access to the admin user on all tables.
- Public users (anon role) can only read the public views and submit enquiries.

### Public Data Separation
- **Private data** (budgets, internal notes, client contacts, invoices, finance, tasks) is NEVER exposed via public endpoints.
- **Public data** is exposed only through the `public_portfolio_projects` and `public_company_profile` views.
- The public share page (`/public/[slug]`) reads ONLY from these views.
- The enquiry form uses a secure Edge Function (`submit-public-enquiry`) that validates input and enforces rate limiting.

### Storage Security
- Supabase Storage bucket `documents` is used for file uploads.
- Only the admin can upload/download from storage via the app.
- Public URLs are generated for files that need to be publicly accessible (e.g., project cover images).

---

## Edge Functions

### submit-public-enquiry
- **Purpose**: Handle public enquiry submissions securely.
- **Endpoint**: Auto-deployed to Supabase Functions.
- **Features**:
  - Input validation (name, email, message)
  - Rate limiting (max 3 enquiries per hour per email)
  - Sanitization
  - Inserts into `enquiries` table
- **Access**: Public (anon role can call).

---

## Backups

### Automatic Backups
- Supabase provides automatic daily backups (retention depends on your plan).
- Backups include the database and storage files.

### Manual Export
- Use Supabase Dashboard → Table → Export to download CSV.
- Use the app's **Data Management** screen to export all records as CSV.

---

## Performance

### Indexes
All frequently queried columns have indexes:
- `projects(public_slug)` for public share links
- `projects(status)`, `tasks(status)`, `invoices(status)` for filtering
- `tasks(due_date)` for sorting
- `transactions(date)`, `transactions(type)` for finance reports

### Query Optimization
- Lists use pagination (not yet implemented in the app — consider adding if lists grow large).
- Dashboard stats are computed client-side from fetched lists (keeps server logic simple).

---

## Migrations

Migrations are in `supabase/migrations/`:

1. `001_init.sql` — Schema, tables, indexes, triggers
2. `002_rls.sql` — RLS policies, views, functions

To add a new migration:
1. Create a new file `supabase/migrations/NNN_description.sql`
2. Run it in Supabase Dashboard → SQL Editor
3. Commit the file to Git

---

## Seed Data

`supabase/seed.sql` contains sample data for testing. Run it after migrations to:
- Create company settings
- Create sample projects, clients, services, tasks, transactions, invoices
- Create a placeholder admin user (you must create the actual auth user in Supabase)

---

## Resetting the Database

To completely reset:

1. Delete the project in Supabase Dashboard.
2. Create a new project.
3. Run migrations and seed.
4. Create the admin user.

Or, to reset data without dropping the project:

```sql
-- Truncate all tables (keeps schema and RLS)
TRUNCATE TABLE admin_users, company_settings, projects, clients, services, team_members, tasks, transactions, invoices, invoice_items, documents, notes, enquiries, activity_logs CASCADE;
-- Then run seed.sql
```
