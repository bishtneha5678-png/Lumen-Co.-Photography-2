# Lumen-Co.-Photography-2
Book your photography session with us and capture your special moments through creative, professional, and timeless photography.
tech stack-React 18 with TypeScript — the UI library and language
Vite — the build tool and dev server (also handles bundling for deployment)
Tailwind CSS 3 — all styling, with a custom design token setup (colors, fonts, animations) in tailwind.config.js
React Router (react-router-dom) — page navigation between Home, Portfolio, Services, Book, and My Booking
Framer Motion (framer-motion) — the gallery layout animations and the portfolio lightbox
Lucide React — all icons
Fonts: Fraunces (serif headings) + Inter (body), loaded from Google Fonts in src/index.css
Backend & Data
Bolt Database (PostgreSQL) — hosted database, accessed with @supabase/supabase-js from src/lib/supabase.ts
Two tables: session_types (the four bookable sessions with INR pricing) and bookings (customer bookings with reference numbers and status)
Row Level Security — the database enforces what visitors can do directly from the browser: anyone can read availability and create a booking, but inserts are validated server-side (valid slots, dates, email) and only the customer-facing columns are writable. No custom server code needed.
Project structure
src/pages/ — one file per page (5 pages)
src/components/ — shared pieces (Navbar, Footer, scroll-reveal animation wrapper)
src/lib/ — database client, data types, and booking logic
src/data/ — portfolio image data
Tooling
TypeScript strict checking (npm run typecheck) and ESLint
No state-management library — React's built-in state covers everything, so the dependency list stays small
authorised owner-neha


