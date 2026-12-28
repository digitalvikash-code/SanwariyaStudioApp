# SanwariyaStudio — Security Documentation

## Overview

SanwariyaStudio is designed with security as a top priority. All business data is private by default, and public sharing is opt-in with strict controls.

---

## Security Principles

1. **Single Admin User** — Only one pre-created administrator can sign in. No public registration.
2. **Row Level Security (RLS)** — All database tables are protected by PostgreSQL RLS policies.
3. **Public/Private Separation** — Public endpoints expose ONLY approved fields via dedicated views.
4. **Least Privilege** — The app uses the Supabase anon key with restricted permissions.
5. **Secure Storage** — Session tokens are stored in secure storage (expo-secure-store on native, localStorage on web).
6. **Input Validation** — All user input is validated before database operations.
7. **Rate Limiting** — Public enquiry form is rate-limited to prevent abuse.

---

## Authentication Security

### Admin User
- Email: `admin@sanwariyastudio.local`
- Password: Set in Supabase Auth (must be strong)
- Only this user can sign in to the app
- Public registration is disabled in Supabase Auth settings

### Session Management
- Uses Supabase Auth with JWT
- Tokens are stored in secure storage:
  - Android/iOS: `expo-secure-store` (encrypted)
  - Web: `localStorage` (same-origin only)
- Tokens are auto-refreshed
- Sessions persist across app restarts

### Sign Out
- Clears the session from Supabase
- Removes the token from secure storage
- Returns to the login screen

---

## Database Security

### Row Level Security (RLS)

All tables have RLS enabled with policies that allow access ONLY to the authenticated admin user.

The `is_admin()` function checks the authenticated user's email:

```sql
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM auth.users() 
    WHERE auth.uid() = id AND raw_user_meta_data->>'email' = 'admin@sanwariyastudio.local'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### Public-Safe Views

To allow public visitors to view published projects without exposing private data, we use dedicated views:

#### public_portfolio_projects
Exposes only:
- id, name, category, public_title, public_description, public_slug, cover_image_url, created_at

#### public_company_profile
Exposes only:
- company_name, tagline, description, email (if public_show_email=true), phone (if public_show_phone=true), address (if public_show_address=true), website, logo_url, enquiry_form_enabled

### What is NEVER Exposed Publicly

- Project budgets
- Internal notes
- Client contact information (email, phone, address, notes)
- Task details
- Invoice details
- Transaction/finance data
- Team member private contact information
- Any private documents

---

## Public Enquiry Security

Public visitors can submit enquiries via the public share page. This is handled by a secure Edge Function.

### Edge Function: submit-public-enquiry

**Location**: `supabase/functions/submit-public-enquiry/index.ts`

**Security Measures**:
1. **Input Validation** — Validates name, email, message before processing
2. **Rate Limiting** — Max 3 enquiries per hour per email address
3. **Sanitization** — Trims and validates string lengths
4. **Secure Insert** — Uses Supabase client with restricted permissions
5. **CORS** — Proper CORS headers for web access

**Rate Limiting Implementation**:
```typescript
const oneHourAgo = new Date(Date.now() - 3600000).toISOString();
const { count } = await supabaseClient
  .from('enquiries')
  .select('id', { count: 'exact', head: true })
  .eq('email', p_email)
  .gt('created_at', oneHourAgo);

if ((count ?? 0) >= 3) {
  return new Response(JSON.stringify({ error: 'Too many messages...' }), { status: 429 });
}
```

---

## Storage Security

### Supabase Storage
- Files are stored in the `documents` bucket
- Only the admin can upload/download via the app
- Public URLs are generated for files that should be publicly accessible
- File metadata is stored in the `documents` table

### File Upload Process
1. User selects file (document or image)
2. App reads file content as base64
3. App uploads to Supabase Storage with a unique path
4. App stores metadata in `documents` table
5. Public URL is generated for sharing

### File Deletion
- When a document is deleted, the app attempts to delete the file from storage
- If storage deletion fails, the metadata is still removed from the database

---

## App Security

### Secure Configuration
- Supabase URL and anon key are stored in environment variables
- NEVER commit `.env` to Git (it's in `.gitignore`)
- Service role key is NEVER used in the app

### Network Security
- All requests use HTTPS
- Supabase provides SSL by default
- Sensitive data is never sent over unencrypted connections

### Offline Security
- The app does not cache private data locally beyond what's necessary
- Session tokens are stored securely
- No sensitive data is written to logs

---

## Data Protection

### Backup
- Supabase provides automatic backups
- Manual exports can be created via the app's Data Management screen
- Exports are CSV files that should be stored securely

### Data Deletion
- Deleting a record removes it from the database
- For storage files, the app attempts to delete the file as well
- All deletions require confirmation
- Activity logs record deletion actions

---

## Audit Trail

The `activity_logs` table records important actions:
- Creating/updating/deleting projects, clients, services, etc.
- Publishing/unpublishing projects
- Changing settings
- Exporting data

Each log entry includes:
- action: What happened (e.g., "Created project")
- details: Additional context (e.g., "Project \"Brand Identity\" was created.")
- created_at: When it happened

---

## Security Checklist for Deployment

- [ ] Supabase RLS policies are enabled and tested
- [ ] Public views expose only approved fields
- [ ] Edge function is deployed and working
- [ ] Admin user exists in Supabase Auth
- [ ] Admin password is strong
- [ ] Public registration is disabled in Supabase Auth
- [ ] Environment variables are set correctly
- [ ] No sensitive data in Git repository
- [ ] Rate limiting is configured for enquiry form
- [ ] Storage bucket policies are secure

---

## Incident Response

If you suspect a security issue:

1. **Do not panic** — The app is designed with defense in depth
2. **Check activity logs** — Look for unusual activity
3. **Review RLS policies** — Ensure they're still in place
4. **Rotate credentials** — Change Supabase anon key if compromised
5. **Contact support** — If using Supabase Pro, contact Supabase support

---

## Best Practices

1. **Use strong passwords** — Admin password should be long and complex
2. **Keep the app updated** — Regularly pull latest changes
3. **Monitor activity** — Check the Activity History screen periodically
4. **Backup regularly** — Use the Export feature to create backups
5. **Limit public exposure** — Only publish projects when ready
6. **Review public settings** — Double-check what's visible in Company Profile
7. **Use secure networks** — Avoid public Wi-Fi for sensitive operations

---

## Known Limitations

1. **No multi-factor authentication** — Supabase Auth supports MFA, but it's not enabled by default. Consider enabling it for the admin user.
2. **No IP restrictions** — The app can be accessed from any IP. Consider using a VPN or IP whitelist if needed.
3. **No automatic backups to external storage** — Supabase backups are automatic, but consider exporting data periodically.
4. **No data encryption at rest** — Supabase encrypts data at rest, but consider additional encryption for highly sensitive data.

---

## Contact

For security-related questions or concerns, please contact the app developer.

**Do not report security issues publicly** — Always report privately to avoid exposing vulnerabilities.
