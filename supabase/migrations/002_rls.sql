-- SanwariyaStudio — Row Level Security (RLS) Policies
-- Run AFTER 001_init.sql

-- Enable RLS on all tables that need protection.
ALTER TABLE company_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- Create an authenticated role for the app user.
-- The anon key connects as 'authenticated' after sign-in.
-- We'll use a single admin user with a known email.

-- Helper: is_admin() checks if the current user is the authenticated admin.
-- Supabase auth uses JWT with email claim.
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM auth.users() 
    WHERE auth.uid() = id AND raw_user_meta_data->>'email' = 'admin@sanwariyastudio.local'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Company settings: only the admin can read/update the single row.
CREATE POLICY "Admin can manage company settings" ON company_settings
  FOR ALL USING (is_admin());

-- Projects: admin can do everything.
CREATE POLICY "Admin can manage projects" ON projects
  FOR ALL USING (is_admin());

-- Clients: admin can do everything.
CREATE POLICY "Admin can manage clients" ON clients
  FOR ALL USING (is_admin());

-- Services: admin can do everything.
CREATE POLICY "Admin can manage services" ON services
  FOR ALL USING (is_admin());

-- Team members: admin can do everything.
CREATE POLICY "Admin can manage team members" ON team_members
  FOR ALL USING (is_admin());

-- Tasks: admin can do everything.
CREATE POLICY "Admin can manage tasks" ON tasks
  FOR ALL USING (is_admin());

-- Transactions: admin can do everything.
CREATE POLICY "Admin can manage transactions" ON transactions
  FOR ALL USING (is_admin());

-- Invoices: admin can do everything.
CREATE POLICY "Admin can manage invoices" ON invoices
  FOR ALL USING (is_admin());

-- Invoice items: admin can do everything.
CREATE POLICY "Admin can manage invoice items" ON invoice_items
  FOR ALL USING (is_admin());

-- Documents: admin can do everything.
CREATE POLICY "Admin can manage documents" ON documents
  FOR ALL USING (is_admin());

-- Notes: admin can do everything.
CREATE POLICY "Admin can manage notes" ON notes
  FOR ALL USING (is_admin());

-- Enquiries: admin can do everything.
CREATE POLICY "Admin can manage enquiries" ON enquiries
  FOR ALL USING (is_admin());

-- Activity logs: admin can do everything.
CREATE POLICY "Admin can manage activity logs" ON activity_logs
  FOR ALL USING (is_admin());

-- Admin users table: only allow the service role to manage (via Edge Functions if needed).
-- The app itself should not touch this table directly.
-- For simplicity we allow the admin user to read it.
CREATE POLICY "Admin can read admin_users" ON admin_users
  FOR SELECT USING (is_admin());

-- Public-safe views for public share pages.
-- These views expose ONLY approved fields.
-- Public users have the 'anon' role; they cannot read the private tables.

-- Public portfolio projects view: only public projects with approved fields.
CREATE OR REPLACE VIEW public_portfolio_projects AS
  SELECT id, name, category, public_title, public_description, public_slug, cover_image_url, created_at
  FROM projects
  WHERE is_public = TRUE;

-- Public company profile view: only approved public fields.
CREATE OR REPLACE VIEW public_company_profile AS
  SELECT
    company_name,
    tagline,
    description,
    CASE WHEN public_show_email THEN email ELSE NULL END AS email,
    CASE WHEN public_show_phone THEN phone ELSE NULL END AS phone,
    CASE WHEN public_show_address THEN address ELSE NULL END AS address,
    website,
    logo_url,
    enquiry_form_enabled
  FROM company_settings
  WHERE id = 1;

-- Grant public read access to views.
ALTER VIEW public_portfolio_projects SET (security_invoker = on);
ALTER VIEW public_company_profile SET (security_invoker = on);

CREATE POLICY "Public can view public projects" ON public_portfolio_projects
  FOR SELECT USING (TRUE);

CREATE POLICY "Public can view public company profile" ON public_company_profile
  FOR SELECT USING (TRUE);

-- Public can insert into enquiries (rate-limited via RPC).
CREATE POLICY "Public can submit enquiries" ON enquiries
  FOR INSERT WITH CHECK (TRUE);

-- Public can read their own enquiry status via a secure RPC.
-- We'll use a function with SECURITY DEFINER that validates and inserts.
