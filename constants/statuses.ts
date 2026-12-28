// Shared status / option definitions used across modules.

export const PROJECT_STATUSES = [
  'Planning',
  'In Progress',
  'On Hold',
  'Completed',
  'Cancelled',
] as const;

export const TASK_STATUSES = ['To Do', 'In Progress', 'Completed'] as const;

export const TASK_PRIORITIES = ['Low', 'Medium', 'High'] as const;

export const INVOICE_STATUSES = ['Draft', 'Sent', 'Paid', 'Overdue', 'Cancelled'] as const;

export const ENQUIRY_STATUSES = ['New', 'Contacted', 'Resolved'] as const;

export const TRANSACTION_TYPES = ['Income', 'Expense'] as const;

export const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'UPI', 'Card', 'Cheque', 'Other'] as const;

export const NOTE_CATEGORIES = ['General', 'Idea', 'Meeting', 'Finance', 'Project', 'Personal'] as const;

export const DOCUMENT_KINDS = ['Document', 'Image', 'Project File'] as const;

export const CURRENCIES = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹)' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($)' },
  { code: 'EUR', symbol: '€', label: 'Euro (€)' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£)' },
  { code: 'AED', symbol: 'د.إ', label: 'UAE Dirham (د.إ)' },
] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];
export type TaskStatus = (typeof TASK_STATUSES)[number];
export type TaskPriority = (typeof TASK_PRIORITIES)[number];
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];
export type TransactionType = (typeof TRANSACTION_TYPES)[number];
