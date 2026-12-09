# Testimonial Wall

A free, ready-to-deploy testimonial site for small businesses that sell through social media.
Customers leave a review in under a minute, the owner approves it, and every approved review lives
on one shareable page, grouped by category.

**Live example:** [thriftbynda](https://thriftbynda-feedback.vercel.app), a concert ticketing service
(the project started as a site for this friend's business).

Built in November 2026 · React + TypeScript · Supabase · Vercel · runs on free tiers.

| Public page | Mobile | Admin |
|---|---|---|
| ![Public page](docs/screenshots/home-desktop.png) | ![Mobile](docs/screenshots/home-mobile.png) | ![Admin moderation](docs/screenshots/admin-dashboard.png) |

---

## Why this exists

Small sellers on Instagram, X, or TikTok live on trust, but their proof is scattered: screenshots
in DMs, story highlights that expire, and comments that get buried. New buyers keep asking *"kak, bukan scammer kan? 🥺"* ("you're not a scammer, right?")
and the owner answers by sending the same screenshots again and again.

This project gives a business **one link** that answers that question, plus a review flow that
is easy for customers and safe for the owner.

## Goals

1. **Build trust fast:** a buyer can see real reviews for the exact category they care about.
2. **Low effort for customers:** no account, mobile-first form, optional photo.
3. **Owner stays in control:** nothing is public until it is approved.
4. **Zero running cost:** fits in the free tiers of Supabase and Vercel.

## What makes it work

- **Organic proof.** Every review is written by the customer, not copied or curated from DMs by
  the seller, so it reads as genuine.
- **A post-sale touchpoint.** The review link gives buyers a reason to come back after the sale
  and tell the seller how it went, good or bad.
- **Evidence, not just words.** Customers can attach a photo from the event (wristband, venue,
  the ticket in hand).
- **Visible source.** Each review shows where the buyer found the seller (Instagram, X, Threads, TikTok,
  WhatsApp, a friend) and can link to their social profile, so others can check they are real.
- **Anonymous if they want.** No account, email, or phone number needed; a nickname is enough.

## How it works

**Categories** group the reviews. For thriftbynda a category is a concert (e.g. *Coldplay Jakarta*);
for another business it could be a product, a service, or a branch. Each category has a 4:5 cover
image and a review count.

**Customer page (`/`)**
- Browse categories (carousel on mobile, sidebar on desktop) and filter reviews by one of them.
- Sort by newest, highest rating, or reviews with photos.
- Write a review: name, rating, story, category (searchable, or type a new one), optional photo,
  optional social handle, and "how did you hear about us".

**Admin page (`/admin`)**
- **Pending:** approve or delete new reviews; fix the category before approving.
- **Published:** search, filter, hide, or delete, with undo.
- **Categories:** add, reorder, upload covers, and turn a customer-typed category into an official one.

## Product decisions

- **Moderation by default.** One fake or abusive review hurts a trust page more than ten missing ones.
- **No sign-up for reviewers.** A honeypot field and a per-browser cooldown stop casual spam
  without adding friction.
- **Protect customers.** The photo hint asks for a venue or wristband photo and warns against
  uploading unused ticket QR codes.
- **Content first.** Review cards show the story and rating, not decoration.
- **Safe previews.** Preview deployments run on demo data, so testing never touches real reviews.

## Tech overview

```
Browser (React + Vite + Tailwind)
   │  public: read approved reviews, submit review, upload photo
   │  admin:  login, moderate, manage categories
   ▼
Supabase: Postgres + Auth + Storage
   - Row Level Security on every table
   - triggers force new reviews to "pending" and only allow photos from the app's bucket
   - admin = row in a private `admins` table (not readable from the browser)
Vercel: static hosting + a daily cron that keeps the free Supabase project awake
```

- Photos are resized in the browser (max 1280 px, about 0.5 MB) before upload.
- No backend server to maintain: security is enforced in the database.
- Without environment variables the app runs in **demo mode** with sample data in `localStorage`.

## Use it for your business (free)

You need free accounts on [GitHub](https://github.com), [Supabase](https://supabase.com),
and [Vercel](https://vercel.com).

**1. Try it locally (demo mode)**

```bash
npm install
npm run dev
```

Open http://localhost:5173 and http://localhost:5173/admin (any email/password works in demo mode).

**2. Set up Supabase (free plan)**

1. Create a new project.
2. SQL Editor: paste [`supabase/schema.sql`](supabase/schema.sql) and run it.
3. Authentication → Sign In / Providers: turn off **Allow new users to sign up**.
4. Authentication → Users → **Add user** with your email and password (auto confirm).
5. Make yourself admin in the SQL Editor:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'you@example.com'
   on conflict do nothing;
   ```
6. Copy `.env.example` to `.env` and fill in the values from Project Settings → API:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```

**3. Deploy on Vercel (free plan)**

1. Fork this repo, then in Vercel: **Add New Project** → import your fork (framework: Vite).
2. Add environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Add `CRON_SECRET` (any random string) to protect the keep-alive endpoint.
4. Deploy. Your site is live at `your-project.vercel.app`.

**4. Make it yours**

- Business name, tagline, info chips, social links: [`src/lib/brand.ts`](src/lib/brand.ts)
- Colors: [`src/index.css`](src/index.css) (`--color-ink`, `--color-paper`, `--color-brand-*`)
- Page title and preview text: [`index.html`](index.html)
- Categories and covers: from the admin page, no code needed

> The interface text is in Indonesian, matching the first business that uses it.

## Project structure

```
src/
  lib/            brand config, data layer (Supabase or demo), types, photo resize
  components/     review card, review form, category picker, modal, toast, icons
  pages/home/     public page
  pages/admin/    login and moderation dashboard
supabase/schema.sql   database, security rules, storage bucket (safe to re-run)
api/keepalive.js      daily ping so the free Supabase project is not paused
```

## Roadmap

- Owner replies shown under a review
- Monthly summary: reviews per category and average rating
- Share a single review as an image for Instagram stories
- English interface option
