# PC ZONE EGYPT

**PC ZONE EGYPT** is a production-ready, bilingual (Arabic RTL / English LTR) e-commerce platform and Progressive Web App (PWA) built specifically for the Egyptian PC hardware and custom gaming rig market.

## Architecture Stack
- **Backend:** 100% Node.js + Express (`backend/server.js`) with Helmet, CORS, CSRF, Rate Limiting, Multer magic-byte upload verification, bcrypt, JWT, and Socket.io real-time chat.
- **Database:** 100% PostgreSQL (`backend/db.js`) using parameterized Prepared Statements (`$1, $2, ...`) with 12 relational tables (`database/schema.sql`) and 40 hardware products (`database/seed.sql`).
- **Frontend:** Installable Progressive Web App (`/frontend`) with `manifest.json`, `service-worker.js`, `offline.html`, `admin.html`, `404.html`, Dark/Light theme switching, and bilingual AR/EN support.

## Repository Structure
```text
├── frontend/                  # Installable PWA Storefront, PC Builder, Compare, Checkout, Admin
├── backend/                   # Express API + Socket.io Server + Security Middleware
├── database/                  # PostgreSQL schema.sql & 40-product seed.sql
├── .github/workflows/         # Automated GitHub -> cPanel deployment workflow
├── .htaccess                  # cPanel Apache / Passenger routing & security rules
├── .env.example               # Environment variables template
├── README.md                  # Local setup & project overview
└── DEPLOY.md                  # Complete Arabic & English cPanel Deployment Guide
```

## Local Setup & Run Instructions

1. **Clone the repository:**
   ```bash
   git clone https://github.com/YOUR_USERNAME/pc-zone-egypt.git
   cd pc-zone-egypt
   ```

2. **Create your PostgreSQL database & import schema + seed:**
   ```bash
   createdb pczone_egypt
   psql -d pczone_egypt -f database/schema.sql
   psql -d pczone_egypt -f database/seed.sql
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env and set DATABASE_URL, JWT_SECRET, CSRF_SECRET, INSTAPAY_NUMBER, INSTAPAY_NAME
   ```

4. **Install backend dependencies & start the server:**
   ```bash
   cd backend
   npm install
   npm start
   ```

5. **Open in browser:**
   - Storefront: `http://localhost:3000`
   - Admin Dashboard: `http://localhost:3000/admin`
