# SanwariyaStudio

**Complete Android Business Management Application**

SanwariyaStudio is a premium, production-ready Android app built with React Native (Expo), TypeScript, and Supabase. It provides a private admin workspace, public portfolio, enquiry management, and all essential business management features in one secure, professional application.

## Features

### Private Admin Workspace
- **Dashboard** with business overview, stats, and recent activity
- **Projects** — Full CRUD with status, budgets, deadlines, internal notes
- **Clients** — Contact management with private details
- **Services** — Service catalog with pricing and public visibility
- **Team** — Team member directory
- **Tasks** — To-do management with priorities and due dates

### Business Management
- **Finance** — Income and expense tracking with monthly charts
- **Invoices** — Create, edit, export as PDF
- **Transactions** — Record and categorize all financial activity
- **Financial Reports** — Income vs expenses, net balance

### Library
- **Documents** — Upload and organize files and images
- **Notes & Ideas** — Private notes with categories and pinning

### Public Features
- **Public Portfolio** — Publish projects with approved public details
- **Share Links** — Generate and share public project links
- **Enquiry Form** — Public visitors can submit enquiries (rate-limited)
- **Security** — Public visitors only see approved fields; private data (budgets, contacts, notes) is never exposed

### Settings
- **Company Profile** — Name, logo, contact, social links, currency
- **Security** — Change admin password
- **Data Management** — CSV export of all records
- **Activity History** — Audit log of all actions

## Technology Stack

- **Frontend**: React Native, Expo, TypeScript, Expo Router
- **Backend**: Supabase (PostgreSQL, Authentication, Storage)
- **State Management**: React hooks, Supabase client
- **Charts**: Custom lightweight bar chart component
- **Build**: Expo EAS Build (APK and AAB)

## Quick Start

### Prerequisites
- Node.js 20+
- npm 10+
- Supabase project
- Android device or emulator

### Setup

1. **Clone and install:**
   ```bash
   git clone <repository-url>
   cd SanwariyaStudioApp
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your Supabase URL and anon key
   ```

3. **Set up Supabase:**
   - Run `supabase/migrations/001_init.sql`
   - Run `supabase/migrations/002_rls.sql`
   - Run `supabase/seed.sql`
   - Create admin user in Supabase Auth (email: admin@sanwariyastudio.local)
   - Deploy edge function: `supabase functions deploy submit-public-enquiry`

4. **Start the app:**
   ```bash
   npx expo start
   ```

5. **Sign in:**
   - Email: admin@sanwariyastudio.local
   - Password: [your Supabase auth password]

### Build APK

```bash
npx eas build --platform android --profile development
```

Download the APK from the provided link and install on your Android device.

## Project Structure

```
SanwariyaStudio/
├── app/                    # Expo Router screens
│   ├── (auth)/             # Authentication screens
│   ├── (tabs)/             # Bottom tab navigation
│   ├── projects/           # Project screens
│   ├── clients/            # Client screens
│   ├── services/           # Service screens
│   ├── team/               # Team screens
│   ├── tasks/              # Task screens
│   ├── finance/            # Finance screens
│   ├── invoices/           # Invoice screens
│   ├── documents/          # Document screens
│   ├── notes/              # Note screens
│   ├── enquiries/          # Enquiry screens
│   ├── portfolio/          # Portfolio screens
│   └── public/             # Public share screens
│
├── components/
│   ├── ui/                 # Reusable UI components
│   └── charts/             # Chart components
│
├── hooks/                  # React hooks
├── lib/                    # Utility functions and clients
├── constants/              # Theme, statuses, etc.
├── types/                  # TypeScript types
│
├── supabase/
│   ├── migrations/         # Database migrations
│   ├── functions/          # Edge functions
│   └── seed.sql            # Seed data
│
├── assets/                 # Static assets
├── docs/                   # Documentation
│
├── app.json               # Expo configuration
├── eas.json                # EAS Build configuration
├── package.json            # Dependencies
└── tsconfig.json           # TypeScript configuration
```

## Security

- ✅ Single admin user (no public registration)
- ✅ Row Level Security (RLS) on all tables
- ✅ Public/private data separation via views
- ✅ Secure session storage
- ✅ Input validation
- ✅ Rate limiting on public enquiry form
- ✅ No sensitive data in Git

See [SECURITY.md](docs/SECURITY.md) for details.

## Documentation

- [Setup Guide](docs/SETUP.md) — Step-by-step setup instructions
- [Database Documentation](docs/DATABASE.md) — Schema, RLS, and migration details
- [Security Documentation](docs/SECURITY.md) — Security principles and implementation
- [User Guide](docs/USER_GUIDE.md) — Complete user manual

## Configuration

### Environment Variables

| Variable | Description |
|----------|-------------|
| `EXPO_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon (public) key |
| `EXPO_PUBLIC_SITE_URL` | (Optional) Public web URL for share links |

### Supabase Configuration

1. Enable RLS on all tables
2. Create policies using the provided migration
3. Deploy the edge function for public enquiries
4. Create storage bucket: `documents`

## Testing

The app has been tested on:
- Android emulator (API 34)
- Android physical devices
- Expo Go app

### Test Checklist

- [ ] Sign in with admin credentials
- [ ] Dashboard loads with sample data
- [ ] Create, read, update, delete projects
- [ ] Publish and unpublish projects
- [ ] Public share links work
- [ ] Public portfolio shows only approved data
- [ ] Enquiry form submits and rate limits
- [ ] Finance tracking works correctly
- [ ] Invoice creation and PDF export
- [ ] File uploads work
- [ ] Notes can be created and pinned
- [ ] Settings can be updated
- [ ] Activity history records actions
- [ ] Data export works

## Performance

- ✅ Optimized database queries with indexes
- ✅ Lightweight UI with minimal dependencies
- ✅ No unnecessary animations or heavy libraries
- ✅ Efficient image handling
- ✅ Proper pagination support (ready for implementation)

## Contributing

This is a closed-source project for SanwariyaStudio. Contributions are not accepted.

## License

Proprietary software. All rights reserved.

## Support

For support, please refer to the [User Guide](docs/USER_GUIDE.md) or contact the app administrator.

---

**SanwariyaStudio v1.0.0**

Built with ❤️ using React Native, Expo, and Supabase.
