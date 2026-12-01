# Fwebhosting (Apexio)

🌐 **Live Website:** [https://fwebhosting-2fe32.web.app](https://fwebhosting-2fe32.web.app)

Full-stack web hosting platform built with Vite, Tailwind CSS, Express, Firebase Admin, Cloudinary, and EmailJS.

## Live Pages

- **Home:** https://fwebhosting-2fe32.web.app/
- **Plans & Services:** https://fwebhosting-2fe32.web.app/services.html
- **User Dashboard:** https://fwebhosting-2fe32.web.app/dashboard.html
- **Admin Panel:** https://fwebhosting-2fe32.web.app/admin.html
- **About:** https://fwebhosting-2fe32.web.app/about.html
- **Contact:** https://fwebhosting-2fe32.web.app/contact.html

## Project Structure

- `frontend/` — Vite multi-page frontend (`index.html`, `services.html`, `dashboard.html`, `admin.html`, `about.html`, `contact.html`, etc.) configured for Firebase Hosting (`dist/`).
- `backend/` — Express API server (`server.js`) using Firebase Admin SDK, Cloudinary, and EmailJS.

## Local Setup

### 1. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

To build for production:

```bash
npm run build
```

### 2. Backend

```bash
cd backend
cp .env.example .env
npm install
npm start
```

> **Note:** Fill in your own credentials inside `frontend/.env` and `backend/.env` (`.env` files are git-ignored to keep secrets safe).
