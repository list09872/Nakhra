# Shop Tracker

Inventory, billing and expense tracking for small shops.
Live demo: https://YOUR-URL.vercel.app
(Backend runs on a free tier and may take up to a minute to wake up.)

## Features
- Secure signup and login (JWT, bcrypt), each shop sees only its own data
- Inventory with stock-in, low-stock alerts and adjustable limits
- Shoply billing screen: transactional checkout that deducts stock
- Charts and reorder suggestions from 28-day sales averages
- Responsive PWA: installable on phone and laptop

## Tech stack
React (Vite), Tailwind CSS, Recharts, Node.js, Express, PostgreSQL,
Vercel, Render, Neon

## Architecture
Browser (Vercel) -> REST API (Render) -> PostgreSQL (Neon)

## Run locally
1. Clone the repo; create backend/.env (DATABASE_URL, JWT_SECRET, PORT)
2. Run the SQL in backend/schema.sql and backend/expenses.sql
3. npm install && npm run dev in backend and in frontend

## What I learned
Auth, relational schema design, SQL transactions, CORS, deployment.
