# Contract Signing Application

## Overview
A contract signing application migrated from Lovable to Replit. Allows admins to create contracts and generate unique URLs for clients to sign using simulated GOV.BR authentication.

## Recent Changes
- **December 18, 2025**: Migrated from Supabase to PostgreSQL with Drizzle ORM
- Restructured to fullstack architecture with client/, server/, and shared/ folders
- Implemented REST API for contract operations

## Architecture

### Project Structure
```
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── components/     # React components
│   │   │   ├── steps/      # Multi-step form components
│   │   │   └── ui/         # Shadcn UI components
│   │   ├── pages/          # Page components (Admin, ClientContract)
│   │   ├── lib/            # Utilities (queryClient, utils)
│   │   └── hooks/          # Custom React hooks
│   └── index.html
├── server/                 # Backend Express application
│   ├── index.ts            # Server entry point
│   ├── routes.ts           # API route definitions
│   ├── storage.ts          # Database storage interface
│   └── vite.ts             # Vite middleware for dev
├── shared/                 # Shared code between frontend/backend
│   └── schema.ts           # Drizzle schema definitions
└── drizzle.config.ts       # Drizzle ORM configuration
```

### Database Schema
- **users**: User accounts (admin/client roles)
- **contracts**: Contract documents with clauses (JSONB)
- **signature_logs**: Records of contract signatures
- **audit_trail**: Audit log for all actions

### API Endpoints
- `GET /api/contracts` - List all contracts
- `GET /api/contracts/:id` - Get contract by ID
- `POST /api/contracts` - Create new contract
- `PATCH /api/contracts/:id` - Update contract
- `POST /api/contracts/:id/sign` - Sign a contract

### Key Technologies
- **Frontend**: React, TanStack Query, Wouter, Shadcn UI, Tailwind CSS
- **Backend**: Express 5, Drizzle ORM, PostgreSQL
- **Build**: Vite, TypeScript, tsx

## User Preferences
- Portuguese (Brazilian) language for UI
- GOV.BR inspired color palette (deep blue primary)
- Professional, government-style design

## Development Notes
- Express 5 uses `/{*splat}` syntax for wildcard routes
- CSS @import statements must precede @tailwind directives
- Database connection via DATABASE_URL environment variable
