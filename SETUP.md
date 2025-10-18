# Fridge Monitor Setup Guide

## Prerequisites

- Node.js 18+ installed
- A Supabase account (free tier works)
- Git (optional)

## Step 1: Install Dependencies

```bash
pnpm install
```

*Note: If you don't have pnpm installed, run: `npm install -g pnpm`*

## Step 2: Set Up Supabase

1. **Create a new Supabase project**
   - Go to [supabase.com](https://supabase.com)
   - Click "New Project"
   - Fill in project details

2. **Get your API credentials**
   - Go to Project Settings → API
   - Copy the `Project URL` and `anon/public` key

3. **Create environment variables**
   - Create a `.env.local` file in the root directory
   - Add your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=your_project_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
```

## Step 3: Set Up Database

Run these SQL scripts in your Supabase SQL Editor (in order):

1. **Schema** - `database/schema.sql`
   - Creates all tables with proper relationships
   - Sets up indexes for performance

2. **RLS Policies** - `database/rls_policies.sql`
   - Enables Row Level Security
   - Configures tenant isolation

3. **Functions** - `database/functions.sql`
   - Creates automated alert generation
   - Sets up helper functions

4. **Sample Data** (optional) - `database/seed_sample_data.sql`
   - Adds test organizations, branches, and fridges

## Step 4: Create First User

1. **In Supabase Dashboard**
   - Go to Authentication → Users
   - Click "Add user"
   - Create a user with email and password

2. **Create User Profile**
   - Go to SQL Editor
   - Run this query (replace with your user's ID):

```sql
INSERT INTO user_profiles (id, email, full_name, role, organization_id, branch_id)
VALUES (
  'your-auth-user-uuid',
  'admin@spar.com',
  'HQ Administrator',
  'hq_admin',
  '550e8400-e29b-41d4-a716-446655440000',
  '550e8400-e29b-41d4-a716-446655440001'
);
```

## Step 5: Run the Application

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Step 6: Log In

Use the credentials you created in Step 4 to log in.

## Application Structure

```
fridge/
├── app/
│   ├── (auth)/
│   │   └── login/          # Login page
│   ├── (dashboard)/
│   │   ├── dashboard/      # Main dashboard
│   │   ├── temperature-readings/  # Record temperatures
│   │   ├── fridge-management/     # Manage fridges
│   │   ├── alerts/         # View and resolve alerts
│   │   └── reports/        # Generate reports
│   └── layout.tsx          # Root layout
├── components/
│   ├── layout/             # Header, Sidebar
│   └── ui/                 # Reusable UI components
├── lib/
│   ├── supabase/           # Supabase client config
│   ├── types/              # TypeScript types
│   └── utils/              # Helper functions
└── database/               # SQL scripts
```

## Features

### 1. Dashboard
- View system statistics
- Recent temperature readings
- Active alerts

### 2. Temperature Readings
- Record temperature for fridges
- View fridge details and acceptable ranges
- Automatic validation
- Today's progress tracking

### 3. Fridge Management
- Register new fridges
- Configure temperature ranges
- Set locations and types
- Deactivate equipment

### 4. Alerts & Notifications
- Critical, High, Medium, Low severity levels
- Automatic alert generation for out-of-range temps
- Resolve alerts
- View alert history

### 5. Reports & Analytics
- Generate custom date range reports
- Filter by location and fridge type
- Compliance metrics
- PDF export functionality

## User Roles

- **HQ Admin**: Full access across all branches
- **Branch Manager**: Manage fridges, view reports, handle alerts
- **Store Staff**: Record temperature readings

## Troubleshooting

### Can't log in
- Verify user exists in Supabase Auth
- Check user_profiles table has matching record
- Verify environment variables are correct

### No data showing
- Check RLS policies are enabled
- Verify user profile has correct organization/branch IDs
- Check browser console for errors

### Database errors
- Ensure all SQL scripts ran successfully
- Check table relationships and foreign keys
- Verify indexes were created

## Security Notes

- All data is tenant-isolated via RLS policies
- Authentication handled by Supabase Auth
- HTTPS required for production
- Environment variables must be kept secure

## Production Deployment

1. Deploy to Vercel, Netlify, or similar platform
2. Set environment variables in platform settings
3. Update Supabase allowed URLs
4. Enable email confirmations in Supabase Auth
5. Set up custom domain (optional)

## Support

For issues or questions, refer to:
- [Supabase Documentation](https://supabase.com/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- Project README.md
