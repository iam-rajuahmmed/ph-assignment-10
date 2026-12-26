# EcoPulse — Smart Waste Collection & Recycling Platform

Full-stack Smart Waste Collection & Recycling Platform built with **Next.js (App Router)**, **Express.js**, **MongoDB / Mongoose**, **Better Auth (MongoDB Adapter + JWT + Google OAuth)**, **Stripe Checkout**, **Cloudinary**, **Google Gemini AI**, **Recharts**, and **Tailwind CSS**.

## Project Structure

- `client/` — Next.js 16 App Router frontend, Better Auth server routes (`/api/auth/[...all]`), public website, and Customer / Operator / Admin dashboards.
- `server/` — Express 5 + TypeScript backend API with Better Auth JWT verification, Mongoose models, MongoDB aggregation analytics, Stripe server-side payment verification, Cloudinary uploads, and Gemini AI chatbot endpoint.

## Quick Setup

### 1. Backend (`server/`)
```bash
cd server
cp .env.example .env
# Edit .env with your MONGODB_URI, STRIPE_SECRET_KEY, GEMINI_API_KEY, CLOUDINARY_* credentials
npm install
npm run seed
npm run dev
```

### 2. Frontend (`client/`)
```bash
cd client
cp .env.example .env.local
# Edit .env.local with matching MONGODB_URI, BETTER_AUTH_SECRET, BETTER_AUTH_URL, NEXT_PUBLIC_API_URL, and optional Google OAuth keys
npm install
npm run dev
```

## Demo Credentials (created by `npm run seed` in `server/`)

- **Admin**: `admin@ecopulse.com` / `Admin@123456` (`/admin/dashboard`)
- **Operator**: `operator@ecopulse.com` / `Operator@123456` (`/operator/dashboard`)
- **Customer**: `customer@ecopulse.com` / `Customer@123456` (`/dashboard`)
