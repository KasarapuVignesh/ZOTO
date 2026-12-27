# ZOTO — Build • Scale • Innovate

MVP for ZOTO (plan v2.0): software development, dedicated engineering teams, and Industry Experience Programmes for students.
One backend serves the website, the founder admin and the Android/iOS app.

| Part | Stack | Folder |
|---|---|---|
| API | Python 3.12+, FastAPI, SQLAlchemy 2, Alembic, PostgreSQL | [backend/](backend/) |
| Website + founder admin | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4 | [web/](web/) |
| Mobile app | Expo SDK 58 (React Native), TypeScript, Expo Router, EAS | [mobile/](mobile/) |

Why ₹50L drives the feature set, and what to do each week, is in [docs/GROWTH_PLAN.md](docs/GROWTH_PLAN.md).

## What's in the MVP

**Public (website + app)**
- Home with the three verticals and their CTAs (Hire ZOTO / Build your team / Join an industry programme), Software development, Dedicated teams, Solutions, Work (portfolio labelled **client / demonstration / student** project), About, Careers & mentors, Contact (business or student), Privacy policy.
- **Industry Programmes** (`/programmes`, "Students" tab in the app): programme cards with fees (₹1,499 / ₹8,499 / ₹13,999), syllabus, technologies, mentors (or mentor criteria until mentors are public), the project & review process, upcoming batches with seats left, single services (₹499–₹999), FAQ, and the student application form (name, email, phone, college, course, year, interests, skill level, programme, batch, terms acceptance). No payment on the form: the team confirms the seat first, then sends the payment link.
- **Programme terms, refund & certificate policy** (`/programme-terms`) and a **mentor / reviewer / trainer interest form** on Careers.
- Enquiry form with every field from the plan: name, company, business email, country, service, project description, budget, timeline, plus roles needed for dedicated teams, consultation booking and UTM capture. Honeypot and per-IP rate limit against spam. Optional email alert to the founder on every new lead.
- SEO basics: per-page metadata, `sitemap.xml`, `robots.txt` (admin is not indexed).

**Mobile app: student ↔ mentor collaboration (Android, iOS-ready)**

The app is focused on students only: business visitors use the website. One app, three experiences, depending on who signs in:

| Who | Tabs | What they do |
|---|---|---|
| **Student** (free sign-up in the app; guests can browse first) | Mentors · Programmes · My sessions · Account | Scroll and search mentors by skill, open a profile (bio, expertise, prices, open times, ratings), book a 1:1 session (mentoring / project review / resume review / mock interview): pick an open time or suggest one, add the topic and GitHub link → mentor accepts → pay via the payment link → meeting link appears → after the session, read the mentor's notes and rate it. Also sees their programme enrolments (attendance, score, certificate). |
| **Mentor** (login created by the founder) | Sessions · Availability · Account | See requests with the student's profile (not their phone/email), accept with a time and Meet/Zoom link or decline with a reason, reschedule, mark completed with notes for the student, open weekly time slots, see ratings and earnings (pending / paid). Can edit their own bio and pause bookings, but not prices. |
| **Founder / ZOTO team** | Overview · Sessions · Mentors · Account | Overview of sessions vs the monthly target, revenue, students signed up and what needs action; record payments (confirms the session), refunds, mentor payouts, schedule/link edits, notes; set each mentor's prices (per session type, standard price if blank), share % (default 60% mentor / 40% ZOTO), listing, and create their app login. |

Rules built in: you pay only after the mentor accepts; meeting links are shown to students only after payment; a student can have at most 3 requests waiting; slots can't be double-booked; paid sessions can't be cancelled by the student (refund policy applies, handled by the founder); students can delete their account in the app (Play Store requirement); staff routes return 403 to student and mentor accounts. Session payments count towards the programmes revenue stream.

**Founder admin (`/admin` on the website, "Overview / Sessions / Mentors" tabs in the app)**
- **Revenue dashboard against the ₹50L target**: invoiced vs collected vs outstanding/overdue (never mixed up), a ramped plan (10% by March, 30% by June, 60% by September, 100% by December), required monthly run rate, progress per revenue stream (projects ₹20L / dedicated ₹20L / programmes ₹10L), MRR with gross margin, weighted pipeline, win rate, and this month's funnel against the KPI targets (20 leads / 5 meetings / 3 proposals).
- **Leads CRM**: pipeline stages New → Contacted → Meeting → Proposal → Negotiation → Won/Lost, activity log (call/email/meeting/note/proposal), follow-up dates, lost reasons, manual entry for LinkedIn/outbound leads, one-click "Convert to client" that creates the client and first engagement.
- **Clients & engagements**: fixed price, T&M, retainer, dedicated developer, squad, managed team; monthly value and delivery cost for margin tracking.
- **Invoices & payments**: multi-currency (INR/USD/GBP/EUR/AUD) with the INR rate stored per invoice, automatic numbering (`ZOTO-2027-0001`), partial payments, void, overdue flags.
- **Students**: every application with filters (status, programme, batch, search); per student: confirm seat, batch and mentor assignment, fee and discounts, payments and refunds (UPI/Razorpay/bank, with reference), attendance, project link and mentor review score, resume review and mock interview flags, feedback rating, notes, and one-click certificate (`ZOTO-C-2027-0001`) when the criteria are met: fee paid, ≥75% attendance, project reviewed with score ≥60. Student fees count towards the programmes revenue stream on the day they're paid; refunds are subtracted.
- **Programmes & batches**: edit fees, syllabus, inclusions and the private payment link; create batches (dates, seats, sessions, schedule, private session link) and see seats taken / paid / collected per batch. Batches are capacity-checked.
- **Mentor sessions** (`/admin/sessions`): every 1:1 booking from the app with filters (needs action, waiting on mentor, awaiting payment, confirmed, completed); record payments, refunds and mentor payouts, edit time and meeting link, internal notes. Dashboard card and alerts for payments to check and money owed to mentors.
- **Mentors, prices & talent**: mentor profiles (listed only when you tick it), per-mentor session prices and share %, accepting-bookings switch, the mentor's app login, and the mentor/developer interest received from the careers page.
- Dashboard **Industry programmes** card: applications and paid enrolments this month against targets (30 / 9), active students, completion rate, average feedback, next batch seats; alerts for applications to review and confirmed students who haven't paid.
- **Website content**: portfolio (with client / demo / student kind), testimonials, job openings. Changes go live on the site within 5 minutes.

Deliberately **not** built yet: custom LMS, payment gateway integration (payments are checked and recorded by the founder), push notifications, in-app chat, video calls (sessions run on Meet/Zoom), mentor self-sign-up (mentors apply on the website careers page and the founder onboards them), auto-matching, client portal, automated billing.

> Plan v2.0 lists "mobile applications" and "student login portal / marketplace" under *not to build*. They were added on the founder's instruction: the app is the student ↔ mentor collaboration product, on the same API.

## Run it locally

Prerequisites: Docker, Python 3.12+, Node 20+.

```bash
# 1. Database
docker compose up -d db

# 2. API  → http://localhost:8000/docs
cd backend
python -m venv .venv
.venv/Scripts/activate            # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env              # then edit ADMIN_PASSWORD and SECRET_KEY
alembic upgrade head
python -m app.seed                # admin user, 2027 targets, 2 demo projects, 7 programmes/services, first 3 batches
python -m app.seed_demo           # LOCAL ONLY: 3 "Demo Mentor" profiles with open times + demo logins (refuses to run in production)
uvicorn app.main:app --reload --port 8000

# 3. Website  → http://localhost:3000  (admin: /admin)
cd web
cp .env.example .env.local
npm install
npm run dev

# 4. Mobile app
cd mobile
cp .env.example .env              # Android emulator: http://10.0.2.2:8000 ; real phone: http://<your-PC-LAN-IP>:8000
npm install
npx expo start                    # press "a" for Android emulator, or scan with a development build
```

If you run the app on a real phone or a different web port, add that origin to `CORS_ORIGINS` in `backend/.env`.

Demo logins after `seed_demo`: student `student.demo@zoto.com` / `Demo!2027`, mentor `mentor.demo@zoto.com` / `Demo!2027`. Never load demo mentors into production: only genuine mentors may be listed.

Default admin login comes from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `backend/.env` (`founder@zoto.com` / `ChangeMe!2027` if unchanged). **Change it before deploying.** Add team members with `POST /api/v1/auth/users`.

## Tests and checks

```bash
cd backend && .venv/Scripts/python -m pytest -q          # 35 tests, SQLite
TEST_DATABASE_URL=postgresql+psycopg://zoto:zoto@localhost:5432/zoto_test .venv/Scripts/python -m pytest -q   # same suite on Postgres (create the DB first)
cd web && npx eslint src && npm run build
cd mobile && npx tsc --noEmit && npx expo lint && npx expo-doctor
```

## Deploy (suggested, low cost)

1. **Database**: managed Postgres (Neon, Supabase, AWS RDS or Render). Copy the connection string as `postgresql+psycopg://…`.
2. **API**: build [backend/Dockerfile](backend/Dockerfile) on Render / Railway / Fly.io / AWS App Runner. The container runs migrations and the idempotent seed on start. Set:
   `ENVIRONMENT=production`, `DATABASE_URL`, `SECRET_KEY` (random 48+ chars — the API refuses to start in production without it), `CORS_ORIGINS=https://zoto.com,https://www.zoto.com`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and optionally `NOTIFY_EMAIL` + `SMTP_*` for new-lead emails. Point `api.zoto.com` at it.
3. **Website**: import [web/](web/) into Vercel. Set `NEXT_PUBLIC_API_URL=https://api.zoto.com` and `NEXT_PUBLIC_SITE_URL=https://zoto.com`.
4. Update the email, LinkedIn URL and domain in [web/src/lib/site.ts](web/src/lib/site.ts) and the hello@zoto.com / zoto.com links in [mobile/src/app/(tabs)/account.tsx](mobile/src/app/(tabs)/account.tsx), [mobile/src/app/login.tsx](mobile/src/app/login.tsx) and [mobile/src/app/booking/[id].tsx](mobile/src/app/booking/[id].tsx).

The admin token is kept in `localStorage` (web) and the device keychain via `expo-secure-store` (app). Good enough for a 1–3 person team; move the web token to an httpOnly cookie when the team grows.

## Publish the Android app to Google Play

Everything in the repo is ready; these steps need your accounts and can't be done for you.

1. **Accounts**: create a Google Play Console developer account (one-time US$25; as a business you'll need a D-U-N-S number) and a free Expo account.
2. **Production API URL**: set `EXPO_PUBLIC_API_URL` in [mobile/eas.json](mobile/eas.json) (`production` and `preview` profiles) to your live API, e.g. `https://api.zoto.com`. Play requires HTTPS.
3. **Build**:
   ```bash
   cd mobile
   npx eas-cli@latest login
   npx eas-cli@latest init                                  # links the project, writes the projectId
   npx eas-cli@latest build -p android --profile preview    # APK to test on your phone
   npx eas-cli@latest build -p android --profile production # .aab for Play; EAS creates and stores the signing key
   ```
4. **Play Console** → Create app "ZOTO" (package `com.zoto.app`, set in [mobile/app.json](mobile/app.json)), then fill in:
   - Store listing: short and full description, icon [mobile/assets/store/play-icon-512.png](mobile/assets/store/play-icon-512.png), feature graphic [mobile/assets/store/feature-graphic-1024x500.png](mobile/assets/store/feature-graphic-1024x500.png), at least 2 phone screenshots (take them from the running app).
   - Privacy policy URL: `https://zoto.com/privacy` (the page is included in the website).
   - Data safety: the app collects name, email, phone, password (hashed), college, course, year of study, interests, skill level, optional GitHub/LinkedIn and goals *for account management and to provide mentoring sessions*; session topics/details are shared with the chosen mentor (not the student's phone or email); data is encrypted in transit; no ads, no selling data; **in-app account deletion** is available (Account → Delete account) and by email.
   - App access: browsing works without login. Give Google reviewer accounts for a student and a mentor (create a real test student via sign-up, and a test mentor with a login that is *not* listed publicly).
   - Content rating questionnaire, target audience 18+ (college students and working professionals; the terms require guardian consent under 18), ads: none.
   - Payments: sessions are live 1:1 services delivered by people, paid via an external payment link. Re-check Google Play's payments policy for person-to-person services before launch.
5. **Upload**: drag the `.aab` into an *Internal testing* release first. Or automate it: create a Play service-account key, save it as `mobile/play-service-account.json` (git-ignored) and run `npx eas-cli@latest submit -p android --profile production`.
6. **Testing requirement**: new *personal* developer accounts must run a closed test with at least 12 testers for 14 days before production access. *Organisation* accounts are exempt, which is another reason to register ZOTO as an organisation.
7. Later updates: bump `version` in `app.json` (versionCode auto-increments), rebuild and resubmit. JS-only changes can ship instantly with `eas update`.

## Project layout

```
backend/   FastAPI app (app/), Alembic migrations, tests
web/       Next.js site: src/app/(site) = public pages, src/app/admin = founder console
mobile/    Expo app: src/app/(tabs) = role-based tabs (student: index=Mentors, programmes, sessions; mentor: requests, availability; team: founder, manage, mentors; everyone: account)
           mentor/[id] profile · book/[id] booking · booking/[id] session detail (student/mentor/founder actions) · login · register · profile · manage-mentor/[id] · apply
docs/      Growth plan to ₹50L
docker-compose.yml   Postgres (+ API container)
```
