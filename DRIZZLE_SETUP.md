# Drizzle Studio Setup Guide

## Prerequisites
- Docker running with PostgreSQL container
- Node.js and pnpm installed
- Project dependencies installed (`pnpm install`)

## Environment Setup

1. **Create `.env.local` file**
   ```bash
   cp .env .env.local
   ```

   Or manually create `.env.local` with your database connection:
   ```env
   POSTGRES_URL=postgresql://postgres:password@localhost:5432/ai_chatbot
   ```

## Running Drizzle Studio

### Option 1: Default Port (4983)
```bash
pnpm db:studio
```
Then open: http://localhost:4983

### Option 2: Custom Port
If port 4983 is already in use, run on a different port:

```bash
npx drizzle-kit studio --port 5433
```
Then open: https://local.drizzle.studio?port=5433

### Option 3: Alternative Custom Ports
You can use any available port:
```bash
npx drizzle-kit studio --port 5555
```
Then open: https://local.drizzle.studio?port=5555

## Troubleshooting

### Port Already in Use Error
If you get "EADDRINUSE" error, either:
1. Kill the existing process:
   ```bash
   lsof -i :4983  # Check what's using the port
   pkill -f "drizzle-kit studio"  # Kill all Drizzle Studio processes  or 
   kill pid # kill pid of port 4983
   ```
2. Or use a different port as shown above

### Database Connection Issues
- Ensure Docker is running
- Verify PostgreSQL container is active
- Check database credentials in `.env.local`
- Confirm database name matches (`ai_chatbot` in this case)

## What You Can Do in Drizzle Studio
- Browse all database tables
- View and edit data directly
- Run SQL queries
- See table relationships and schema
- Export data in various formats

## Important Notes
- **Never use port 5432** - This is reserved for PostgreSQL itself
- The drizzle config (`drizzle.config.ts`) looks for `.env.local` by default
- Drizzle Studio is currently in Beta, so some features may change