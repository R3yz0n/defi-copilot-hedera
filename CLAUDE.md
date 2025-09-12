# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Development
- `pnpm dev` - Start development server with Turbo mode
- `pnpm build` - Run database migrations and build the Next.js application
- `pnpm start` - Start production server

### Code Quality
- `pnpm lint` - Run Next.js lint and Biome lint with write/unsafe flags
- `pnpm lint:fix` - Fix linting issues automatically
- `pnpm format` - Format code using Biome

### Database
- `pnpm db:migrate` - Run database migrations using `lib/db/migrate.ts`
- `pnpm db:generate` - Generate Drizzle schema
- `pnpm db:studio` - Open Drizzle Kit Studio for database management
- `pnpm db:push` - Push schema changes to database
- `pnpm db:pull` - Pull schema from database

### Testing
- `pnpm test` - Run Playwright E2E tests (sets PLAYWRIGHT=true environment variable)

## Architecture

### Tech Stack
- **Framework**: Next.js 15 with App Router and Partial Pre-rendering (PPR)
- **Styling**: Tailwind CSS with shadcn/ui components
- **Database**: PostgreSQL with Drizzle ORM (schema in `lib/db/schema.ts`)
- **Authentication**: Auth.js (NextAuth v5) with guest/anonymous support
- **AI Integration**: Vercel AI SDK with support for xAI, OpenAI, and other providers
- **File Storage**: Vercel Blob
- **Caching**: Redis for session management

### Key Directories
- `app/(chat)/` - Main chat interface with streaming support
- `app/(auth)/` - Authentication flows (login, register, guest)
- `components/` - Shared React components, primarily using shadcn/ui
- `lib/ai/` - AI SDK configuration, models, prompts, and tool definitions
- `lib/db/` - Database schema, queries, and migrations
- `lib/editor/` - ProseMirror-based rich text editor with markdown support

### Core Features
- **Multi-model Chat**: Supports switching between chat models (standard and reasoning)
- **Data Streaming**: Real-time message streaming with `DataStreamHandler`
- **Document Tools**: AI tools for creating and updating documents
- **File Processing**: Support for various file types including images and CSVs
- **Session Management**: Persistent chat history with visibility controls (private/public)

### Environment Variables
Required environment variables (see `.env.example`):
- `AUTH_SECRET` - Authentication secret key
- `XAI_API_KEY` - xAI API key for chat models
- `POSTGRES_URL` - PostgreSQL connection string
- `BLOB_READ_WRITE_TOKEN` - Vercel Blob storage token
- `REDIS_URL` - Redis connection string

### Code Style
- **Formatter**: Biome with 2-space indentation, single quotes for JS/TS
- **Linter**: Biome with custom rules (see `biome.jsonc`)
- **TypeScript**: Strict mode enabled with path alias `@/*`
- **Component Patterns**: Prefer composition with shadcn/ui primitives