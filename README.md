# LifeLink – Organ Donation Management Platform

> **Educational / final-year project. Not for real medical use.** All people, hospitals and numbers are demo data.

Next.js 14 (App Router, JavaScript) · MongoDB + Mongoose · NextAuth (credentials + JWT + email OTP) · Zod · Nodemailer · Recharts · Leaflet/OpenStreetMap · Server-Sent Events.

## Quick start
```bash
npm install
cp .env.example .env.local     # fill in MONGODB_URI and NEXTAUTH_SECRET
npm run seed                   # demo data (empties the collections first!)
npm run dev                    # http://localhost:3000
npm test                       # matching-engine unit tests
```
Requires Node 20+ and a MongoDB database (a free Atlas cluster works).
For local development set `REQUIRE_2FA=false` in `.env.local`, or `DEV_SHOW_OTP=true` to see hospital/admin OTP codes in the UI.

## Demo logins (password for all: `Demo@1234`)
| Role | Email |
|---|---|
| Admin | `admin@lifelink.demo` |
| Hospital | `hospital1@lifelink.demo` … `hospital5@lifelink.demo` |
| Donor | `donor1@lifelink.demo` … `donor30@lifelink.demo` |
| Recipient | `recipient1@lifelink.demo` … `recipient20@lifelink.demo` (4–20 are on the waiting list) |

Hospital and admin sign-in uses a 6-digit email code (see above). With no SMTP configured, emails are only logged to the console.

## What is included
- **Auth:** register, sign-in, role-based middleware, bcrypt, email OTP for hospital/admin, audit log.
- **Donor:** pledge form (edit/withdraw), next-of-kin email notice, consent records, screening booking, profile completion.
- **Recipient:** medical-need registration, verification by hospital, journey tracker, waiting time.
- **Hospital:** approval flow, recipient verification, organ inventory, **matching engine** with score breakdown, match state machine (suggested → review → approved → confirmed), surgery scheduling with theatre double-booking protection, case notes API.
- **Admin:** stats + charts, hospital approval queue, user search/block/delete, audit log, duplicate-phone fraud flags, article publishing.
- **Public:** landing (live counters), hospital locator with Leaflet map, awareness hub with search and categories.
- **Shared:** notification bell (SSE with polling fallback), messages API, global search API, Cloudinary signed-upload API, rate limiting, input sanitising, consistent JSON envelope.

### Matching engine (`lib/matching.js`)
Pure function, no database access. Hard filters: organ type and ABO blood compatibility. Score (0–100) = urgency 30% + waiting time 25% + distance 20% + age/size fit 15% + HLA 10%. The server recomputes every score; the client is never trusted. Run `npm test` for the 7 unit tests.

## Project structure
```
app/            pages + app/api route handlers (28 routes)
components/     UI + forms + HospitalConsole + AdminPanel
lib/            db, auth, matching, schemas (Zod), mailer, utils
models/         16 Mongoose models
scripts/        seed.js (+ demo content)
tests/          matching.test.js
preview/        the standalone HTML design preview (open in a browser)
```

## Honest status – please read
- Verified here: `npm install`, the production **build**, and the matching-engine **unit tests** all pass. The API routes and pages were **not run against a live MongoDB** in the environment where this was written, so expect to fix small integration bugs on first run.
- **Not ported from the design preview** (the preview HTML in `/preview` shows them): eligibility quiz, Hindi/Bengali UI, command palette, PDF donor card/certificate/reports, surgery calendar, chat UI, admin heatmap, content-management UI, patient/hospital registration wizards (plain forms are used instead).
- Styling uses a plain CSS design system (`app/globals.css`) instead of Tailwind + shadcn/ui, to keep the project small.
- The document upload UI is not wired: the API (`/api/uploads/sign`, `/api/documents`) is ready for Cloudinary.
- Rate limiting is in-memory (use Redis/Upstash in production). Add HTTPS, secrets management and a real security review before any real use.
