-- SanwariyaStudio — Seed Data
-- Run this AFTER migrations to create the initial admin user and company settings.
-- You will need to set the password for the admin user manually via Supabase Auth.

-- Insert company settings singleton.
INSERT INTO company_settings (id, company_name, tagline, description, currency, currency_symbol)
VALUES (1, 'SanwariyaStudio', 'Creative studio', 'Professional business workspace.', 'INR', '₹')
ON CONFLICT (id) DO NOTHING;

-- Create the admin user in the auth.users table.
-- IMPORTANT: This does NOT set a password. You must create the user in Supabase Auth.
-- Steps:
-- 1. In Supabase Dashboard → Authentication → Users → Add User.
-- 2. Email: admin@sanwariyastudio.local
-- 3. Password: set your own secure password.
-- 4. Confirm the user.
-- 5. Then the app will be able to sign in with that email/password.

-- Insert a sample admin entry in admin_users (optional — the app uses auth.users).
INSERT INTO admin_users (email, password_hash)
VALUES ('admin@sanwariyastudio.local', 'placeholder-hash')
ON CONFLICT (email) DO NOTHING;

-- Sample projects (private by default).
INSERT INTO projects (name, description, category, status, budget)
VALUES
  ('Brand Identity', 'Full brand identity package for a startup.', 'Branding', 'Planning', 50000),
  ('E-commerce Website', 'Custom online store with payment integration.', 'Web', 'In Progress', 120000),
  ('Product Photography', 'High-quality product photos for catalog.', 'Photography', 'Completed', 35000)
ON CONFLICT DO NOTHING;

-- Sample clients.
INSERT INTO clients (name, company, email, phone)
VALUES
  ('Rahul Sharma', 'Sharma Enterprises', 'rahul@sharma.co', '+91 98765 43210'),
  ('Priya Verma', 'Creative Solutions', 'priya@creative.in', '+91 98123 45678')
ON CONFLICT DO NOTHING;

-- Sample services.
INSERT INTO services (name, description, category, pricing_info, is_public)
VALUES
  ('Logo Design', 'Unique logo design with 3 revisions.', 'Design', '₹8,000', TRUE),
  ('Website Development', 'Responsive website from scratch.', 'Development', 'From ₹40,000', TRUE),
  ('Social Media Graphics', 'Monthly social media graphics package.', 'Design', '₹5,000/month', FALSE)
ON CONFLICT DO NOTHING;

-- Sample team member.
INSERT INTO team_members (name, role, description)
VALUES ('Vikash', 'Founder & Creative Director', 'Leads all creative projects.')
ON CONFLICT DO NOTHING;

-- Sample tasks.
INSERT INTO tasks (title, description, project_id, due_date, priority, status)
VALUES
  ('Design logo variations', 'Create 5 logo options for client review.', 
   (SELECT id FROM projects WHERE name = 'Brand Identity' LIMIT 1), '2026-02-15', 'High', 'To Do'),
  ('Homepage wireframe', 'Wireframe for new e-commerce site.',
   (SELECT id FROM projects WHERE name = 'E-commerce Website' LIMIT 1), '2026-02-20', 'High', 'In Progress'),
  ('Photo retouching', 'Retouch product photos.',
   (SELECT id FROM projects WHERE name = 'Product Photography' LIMIT 1), '2026-02-10', 'Medium', 'Completed')
ON CONFLICT DO NOTHING;

-- Sample transactions.
INSERT INTO transactions (type, amount, category, date, payment_method)
VALUES
  ('Income', 25000, 'Project Payment', '2026-01-05', 'Bank Transfer'),
  ('Expense', 5000, 'Software', '2026-01-10', 'Card'),
  ('Income', 15000, 'Retainer', '2026-01-15', 'UPI')
ON CONFLICT DO NOTHING;

-- Sample invoice.
INSERT INTO invoices (invoice_number, client_id, client_name, client_email, issue_date, due_date, subtotal, tax_percent, discount, total, status)
VALUES ('INV-0001', 
        (SELECT id FROM clients WHERE name = 'Rahul Sharma' LIMIT 1),
        'Rahul Sharma', 'rahul@sharma.co',
        '2026-01-20', '2026-02-05',
        25000, 18, 0, 29500, 'Sent')
ON CONFLICT DO NOTHING;

-- Sample invoice items.
INSERT INTO invoice_items (invoice_id, description, quantity, rate, amount)
VALUES (
  (SELECT id FROM invoices WHERE invoice_number = 'INV-0001' LIMIT 1),
  'Brand Identity Package', 1, 25000, 25000
)
ON CONFLICT DO NOTHING;

-- Sample note.
INSERT INTO notes (title, body, category, is_pinned)
VALUES ('New client onboarding', 'Remember to send welcome email and collect branding assets.', 'Meeting', TRUE)
ON CONFLICT DO NOTHING;

-- Log seed action.
INSERT INTO activity_logs (action, details)
VALUES ('Database seeded', 'Initial sample data was inserted via seed.sql.')
ON CONFLICT DO NOTHING;
