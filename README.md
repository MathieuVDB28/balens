# Balens - Budget Management App

A comprehensive budget management PWA built with Next.js, featuring household tracking and investment portfolio monitoring.

## Features

- 💰 Personal budget tracking with income and expenses
- 🏠 Household management for shared finances
- 📈 Investment portfolio tracking (crypto, stocks, real estate, savings)
- 📊 Visual analytics with charts and diagrams
- 🏷️ Smart categories for better organization
- 📱 PWA ready - install as an app on your device
- 🔐 Secure authentication with NextAuth

## Tech Stack

- **Framework**: Next.js 15 with App Router
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth v5
- **Styling**: Tailwind CSS
- **PWA**: next-pwa

## Getting Started

### Prerequisites

- Node.js 18+
- Docker (for PostgreSQL)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd balens
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` and update the values if needed (default values work for local development).

4. Start PostgreSQL with Docker:
```bash
docker compose up -d
```

5. Run database migrations:
```bash
npx prisma migrate dev
```

6. Start the development server:
```bash
npm run dev
```

7. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Database Management

### View database with Prisma Studio
```bash
npx prisma studio
```

### Create a new migration
```bash
npx prisma migrate dev --name <migration-name>
```

### Reset database
```bash
npx prisma migrate reset
```

### Stop PostgreSQL
```bash
docker compose down
```

### Stop PostgreSQL and remove data
```bash
docker compose down -v
```

## Project Structure

```
balens/
├── app/
│   ├── api/              # API routes
│   ├── auth/             # Authentication page
│   ├── dashboard/        # Protected dashboard pages
│   ├── components/       # Shared components
│   └── page.tsx          # Landing page
├── lib/
│   ├── auth.ts           # NextAuth configuration
│   └── prisma.ts         # Prisma client
├── prisma/
│   └── schema.prisma     # Database schema
├── public/               # Static assets
└── types/                # TypeScript type definitions
```

## Authentication

The app uses NextAuth v5 with credentials provider for authentication. Users can:
- Sign up with email, password, first name, last name, gender, and age
- Login with email and password
- Access protected dashboard routes

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint