# Listdem — Live Reverse E-Commerce Platform (MENN Stack)

**Listdem** is an Uber-style reverse e-commerce marketplace where **buyers broadcast what they want to buy** (item, budget, urgency, location) and **online sellers get pinged in real time** to compete with live price + ETA pitches.

## Tech Stack (MENN + Socket.IO)
- **M**ongoDB (Mongoose ODM + automatic `mongodb-memory-server` fallback with seeded demo data when `MONGODB_URI` is not set)
- **E**xpress.js (TypeScript REST API, JWT auth, Zod validation)
- **N**ext.js 15 (App Router, TypeScript, Tailwind CSS v4)
- **N**ode.js + **Socket.IO** (real-time seller Online/Offline presence, live request dispatch, competing pitch arrival, instant deal lock)

## Project Structure
- `backend/` — Express API + Mongoose models (`User`, `BuyRequest`, `Pitch`) + Socket.IO dispatch server (`http://localhost:4000`)
- `frontend/` — Next.js App Router UI (`http://localhost:3000`)
  - `/` — Live marketplace feed & 1-click demo launcher
  - `/auth` — Sign in, Buyer/Seller signup, and 5 seeded demo accounts
  - `/buyer` — Buyer Hub for broadcasting buy requests
  - `/buyer/requests/[id]` — Live Request War Room (real-time competing pitches, sort by Lowest Price / Fastest ETA, Accept Pitch & Lock Deal, Mark Fulfilled)
  - `/seller` — Seller Dispatch Console (Uber-style Online/Offline toggle, live dispatch radar, floating incoming request alerts, pitch editor, Won Deals)

## Running Locally

1. Install dependencies (already installed if bootstrapped):
   ```bash
   npm install
   npm run install:all
   ```

2. (Optional) Configure MongoDB:
   - Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI` to your local MongoDB or MongoDB Atlas string.
   - If you leave `MONGODB_URI` blank, the backend automatically starts an in-memory MongoDB instance and seeds 5 demo accounts, 4 live buy requests, and 4 competing pitches.

3. Start both servers concurrently:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:3000`
   - Backend API + Socket.IO: `http://localhost:4000`

## Testing the Real-Time Uber Flow
Open two browser windows side by side at `http://localhost:3000`:
1. **Window A (Buyer)**: Click **Try Live as Buyer (Alex)** (`buyer@listdem.app` / `demo1234`) → Click **Post Buy Request** and broadcast an item.
2. **Window B (Seller)**: Click **Try Live as Seller (Maya)** (`seller@listdem.app` / `demo1234`) → Make sure your status is **ONLINE**. You'll immediately receive a floating **Incoming Live Request** dispatch popup — click **Pitch Offer Now** and submit your price + ETA.
3. **Window A (Buyer)**: Watch Maya's pitch appear live in the War Room without refreshing → Click **Accept Pitch & Lock Deal** → Window B immediately gets a **Pitch Accepted — Deal Locked!** notification!
