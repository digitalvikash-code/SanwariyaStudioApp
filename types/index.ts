// Shared TypeScript types mirroring the PostgreSQL schema.

export interface CompanySettings {
  id: string;
  company_name: string;
  tagline: string | null;
  description: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  website: string | null;
  logo_url: string | null;
  social_links: Record<string, string>;
  currency: string;
  currency_symbol: string;
  public_portfolio_enabled: boolean;
  public_show_email: boolean;
  public_show_phone: boolean;
  public_show_address: boolean;
  enquiry_form_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  client_id: string | null;
  start_date: string | null;
  deadline: string | null;
  status: string;
  budget: number | null;
  internal_notes: string | null;
  is_public: boolean;
  public_title: string | null;
  public_description: string | null;
  public_slug: string | null;
  cover_image_url: string | null;
  created_at: string;
  updated_at: string;
  clients?: { name: string } | null;
}

export interface Client {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Service {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  pricing_info: string | null;
  cover_image_url: string | null;
  is_active: boolean;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string | null;
  profile_image_url: string | null;
  email: string | null;
  phone: string | null;
  description: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  project_id: string | null;
  due_date: string | null;
  priority: string;
  status: string;
  created_at: string;
  updated_at: string;
  projects?: { name: string } | null;
}

export interface Transaction {
  id: string;
  type: 'Income' | 'Expense';
  amount: number;
  category: string | null;
  date: string;
  payment_method: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  client_id: string | null;
  client_name: string | null;
  client_email: string | null;
  issue_date: string;
  due_date: string | null;
  subtotal: number;
  tax_percent: number;
  discount: number;
  total: number;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  invoice_items?: InvoiceItem[];
  clients?: { name: string } | null;
}

export interface DocumentRecord {
  id: string;
  name: string;
  kind: string;
  file_url: string;
  file_size: number | null;
  mime_type: string | null;
  project_id: string | null;
  created_at: string;
  updated_at: string;
  projects?: { name: string } | null;
}

export interface Note {
  id: string;
  title: string;
  body: string | null;
  category: string;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
}

export interface Enquiry {
  id: string;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  project_id: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  details: string | null;
  created_at: string;
}

export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  totalClients: number;
  pendingTasks: number;
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  newEnquiries: number;
  overdueInvoices: number;
}
