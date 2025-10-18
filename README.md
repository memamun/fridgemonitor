# Fridge Temperature Monitoring & Reporting System

A secure, multi-tenant web application for monitoring and reporting fridge temperatures in retail environments.

## Features

- 🔐 **Secure Authentication** - Role-based access control (HQ Admin, Branch Manager, Store Staff)
- 🏢 **Multi-tenant Architecture** - Complete data isolation between brands and branches
- 📊 **Real-time Dashboard** - Monitor temperature readings and alerts
- 🌡️ **Temperature Recording** - Digital capture with automated validation
- ❄️ **Fridge Management** - Register and configure monitoring equipment
- 🚨 **Alert System** - Automated notifications for out-of-range temperatures
- 📈 **Reporting & Analytics** - Generate PDF reports with compliance metrics

## Getting Started

### Prerequisites

- Node.js 18+ installed
- Supabase account (for database and authentication)

### Installation

1. Clone the repository
2. Install dependencies:
```bash
pnpm install
```

3. Create a `.env.local` file based on `.env.example` and add your Supabase credentials:
```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

4. Run the development server:
```bash
pnpm dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

### Database Setup

Run the SQL scripts in the `database` folder in your Supabase SQL editor to create tables and configure Row Level Security.

## Tech Stack

- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: TailwindCSS
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Icons**: Lucide React
- **PDF Generation**: jsPDF

## Project Structure

```
├── app/                    # Next.js app directory
│   ├── (auth)/            # Authentication pages
│   ├── (dashboard)/       # Protected dashboard pages
│   └── api/               # API routes
├── components/            # React components
│   ├── layout/           # Layout components
│   └── ui/               # Reusable UI components
├── lib/                  # Utility functions
│   ├── supabase/        # Supabase client
│   └── types/           # TypeScript types
└── database/            # Database schema and migrations

## User Roles

- **Store Staff**: Record temperature readings
- **Branch Manager**: View reports, manage fridges, handle alerts
- **HQ Admin**: Full access across all branches (within organization)

## License

Private - All Rights Reserved
