# Dukaango — Local Vendor and Small Business Connect Around RVCE

A Design Thinking Lab (DTL) project at RV College of Engineering, Bengaluru.

Dukaango helps RVCE students find nearby tiffin services, printing shops, tailors, laundries,
cobblers and repair shops. They can compare indicative prices and contact vendors directly on
WhatsApp. Vendors get a simple dashboard to manage their listing without any technical knowledge,
and the Dukaango team reviews listings in an admin portal.

Aligned with **SDG 1** (No Poverty), **SDG 8** (Decent Work and Economic Growth) and
**SDG 11** (Sustainable Cities and Communities).

> **Prototype MVP.** Every listed business, price, opening time and rating is fictional demo data.
> Everything is stored only in your browser's `localStorage`. Sign-in is a demo (no passwords), and
> there is no shared database yet.

## Run locally

Requires Node.js 20.19+ (tested with Node 24).

```bash
npm install
npm run dev        # http://localhost:5173 (or the next free port)
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
npm run lint       # oxlint
```

## Three portals

The landing page (`/`) offers three portals. Each has its own sign-in page, colour, navigation and
dashboard. All three read and write the **same** vendor data, so a change in one shows up in the others
immediately, even in another tab.

| Portal | Colour | Routes | What it does |
| --- | --- | --- | --- |
| Student | Forest | `/student/login`, `/student/dashboard`, `/student/vendors`, `/student/vendors/:id`, `/student/compare` | Search and filter, categories, vendor profiles with PriceBoard, trust badges, Open-Now and reviews, **price comparison** (the same service across vendors, sortable, cheapest marked) and WhatsApp Quick Order |
| Vendor | Marigold | `/vendor/login`, `/vendor/dashboard`, `/vendor/profile`, `/vendor/onboarding`, `/vendor/preview` | The vendor's **own** business only: listing status, inline price editing, add/remove services, availability switch, opening hours, enquiries, Speak-to-List onboarding, student-view preview. No competitor prices or comparison anywhere |
| Admin | Charcoal | `/admin/login`, `/admin/dashboard`, `/admin/listings`, `/admin/shops/new`, `/admin/listings/:id`, `/admin/listings/:id/edit`, `/admin/categories`, `/admin/activity` | Platform statistics; **add new shops** (details, location, contact, hours, services and prices, photo upload, availability, publish now or save as draft); edit any shop; publish/unpublish; approve/reject vendor submissions (with a reason the vendor sees); simulated visit checks; delete; show/hide categories; activity log |

Only **published** (approved) listings are visible to students. Listing states: `pending` (vendor submitted),
`approved` (live), `rejected` (vendor must fix), `draft` (unpublished by the admin team). Each listing records
`createdBy` (`seed`, `vendor` or `admin`), and `ownerId` (the vendor account) is left empty for admin-added shops
so it can be linked to a vendor account later.

New listings and fixed rejected listings go back to
*Pending*. Each portal keeps its own demo session, so one browser can have all three open side by side.

Other routes: `/prototype` (test kit), `/brand` (identity sheet). The old `/vendors…` and
`/vendor-dashboard…` URLs redirect into the student and vendor portals.

## Languages

English (`en-IN`), ಕನ್ನಡ (`kn-IN`) and हिन्दी (`hi-IN`) across all three portals. The choice is saved in
`localStorage` (`nearrvce:lang`) and applies in every open tab. Strings live in `src/i18n/` (`en.ts` is the
source; `kn.ts` and `hi.ts` must contain every key or the build fails). Portal strings are in
`src/i18n/portal/`. Speak-to-List sets the speech recognition language to the selected locale and never
silently falls back to English. The Kannada and Hindi text should be reviewed by native speakers before launch.

## Design Thinking prototype features

**Solution 1 — Verified Vendor Profile**

- **PriceBoard** — every item with its indicative price, a note on when the vendor last changed prices (demo listings say "Sample prices"), and, for students only, a comparison with similar listings.
- **Trust Score Badge** — a 0–100 score from a visible checklist (3+ prices, hours, details, contact number, 3+ reviews, in-person check). Levels: New → Profile complete → Community reviewed → Verified. No listing is genuinely verified; the admin portal can *simulate* the check and the badge then reads "Verified (simulated)".
- **Open-Now Alerts** — Open now / Closing soon / Opens soon / Closed, computed live from structured weekly hours plus the vendor's "temporarily closed" switch.
- **Photo-Proof Reviews** — sample reviews (labelled "Sample review", with illustrative SVG photos) plus reviews students add in this browser, with up to two compressed photos.

**Solution 2 — Speak-to-List + Quick Order**

- **Speak-to-List** — browser speech recognition (`en-IN`, `kn-IN` or `hi-IN`, Chrome/Edge) or typed text. Simple rules pick out the shop name, category, location, hours and "item for N rupees" prices (number words like "forty" work). Results fill the form for review; nothing is saved until the vendor presses Save.
- **WhatsApp Quick Order** — choose items and quantities on the PriceBoard, add a note, preview the message and open `wa.me`. No payment is taken. Demo listings have no real number, so WhatsApp asks the student to choose a contact. Each order started is logged locally and shown on the dashboard, next to clearly labelled sample enquiries.

## Project structure

```
src/
  types/                   vendor.ts (Vendor, ServiceItem, OrderEnquiry, Review), user.ts (Role, AppUser, Session), activity.ts
  data/                    Demo data only: demoVendors, demoUsers, sampleEnquiries, sampleActivity, categories
  repositories/            Data access: localStorage for demo mode, supabase/ for live mode
    vendorRepository.ts    Vendors + their services: load/seed/save, validation, migration
    enquiryRepository.ts   Quick Order enquiries (per vendor)
    activityRepository.ts  Admin activity log
    settingsRepository.ts  Hidden categories
  auth/                    Sessions (demo in session.ts, Supabase in liveAuth.ts) and the RequireRole route guard
  context/ hooks/          VendorProvider (shared vendor state for all portals), useVendors, usePublicVendors
  lib/                     Pure logic: compare.ts (student price comparison), filters, orders, hours, trust, speechParser, ...
  i18n/                    Dictionaries and the language store
  components/
    portal/                Portal themes and the per-portal header
    layout/ ui/ vendors/   Shared layout, UI kit and vendor components
  pages/                   Landing, sign-in, student pages, vendor/, admin/
```

## Supabase

The app has two modes, chosen by environment variables:

| | Demo mode | Live mode |
| --- | --- | --- |
| When | Either variable is missing or still a placeholder | Both variables are set |
| Data | This browser's `localStorage`, seeded with fictional shops | Supabase `shops`, `listings`, `quick_orders` |
| Sign-in | Pick a demo account, no password | E-mail and password; role comes from `profiles` |

### Setup

1. In Supabase, open **SQL Editor** and run `supabase/schema.sql`. To start with the fictional demo shops
   and their RVCE locations, run `supabase/seed_demo.sql` as well.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local` (see `.env.example`), and in
   Vercel under **Settings → Environment Variables**. Redeploy afterwards: Vite reads them at build time.
3. Under **Authentication → URL Configuration**, set the Site URL to the deployed address and add
   `http://localhost:5173/**` to the redirect URLs, so confirmation e-mails link to the right place.
4. Create the admin under **Authentication → Users**, then run the `update public.profiles` statement at the
   end of `schema.sql`. There is no admin sign-up.

Never put a secret (`sb_secret_…`) or service-role key in this project. Everything in a `VITE_` variable is
visible to anyone who opens the site, and a secret key bypasses all the rules below.

### Who can do what

Enforced in the database by Row Level Security, column grants and a trigger, not by the frontend:

- **Everyone** reads live shops and their listings.
- **Students** record Quick Orders and read their own.
- **Vendors** add and edit their own shop and its listings. New shops are always `pending`; a vendor can't
  publish or verify a shop, or change its owner.
- **Admins** read and change every shop, including shops with no owner, and read all profiles and orders.
- Sign-up can only create student or vendor accounts, and nobody can change their own role.

### Not in the database yet

Reviews (writing one is switched off in live mode), hidden categories, and a shared activity log (the admin
feed shows only what was done in that browser). Vendors don't see recorded Quick Orders in their dashboard;
orders reach them on WhatsApp.

## Key behaviours

- **Persistence.** On first visit the demo vendors are seeded into `localStorage` (`nearrvce:vendors`).
  Later visits load the saved data, so the seed never overwrites your edits. If the stored data is
  unreadable, it is copied to `nearrvce:vendors:corrupt-backup` and the demo data is restored. Damaged
  individual records are skipped. In both cases the dashboard shows a notice. "Reset demo data"
  asks for confirmation first.
- **Student-Friendly badge.** A listing has to opt in. The badge then shows only when a published
  rule is met: the starting price is within the category benchmark in `categories.ts`, or the vendor
  states a concrete student offer. Profiles explain why the badge appears.
- **Ratings.** Only demo records have aggregate ratings, and they are labelled as samples. Reviews
  students add are stored in this browser only.
- **Admin statistics** are counted from the data in this browser. They are not real usage figures.
- **Locations.** Demo listings have an area note and an illustrative map pin (`coords`) within about 1 km
  of RVCE, shown as an "Open in Maps" link. The pins don't mark real shops. Changing a listing's area
  note removes its pin, since the form has no pin field yet.
- **WhatsApp.** Links use `https://wa.me/<91XXXXXXXXXX>?text=<enquiry>`. Numbers are normalised and
  validated as Indian mobile numbers. If no valid number is available, the button is disabled.

### Demo contact numbers

The fictional demo vendors ship **without phone numbers**, so no made-up number points at a real
person. To demonstrate WhatsApp on the demo listings during a presentation, set a number your team
controls in `src/data/demoContacts.ts`:

```ts
export const DEMO_WHATSAPP_NUMBER = '98xxxxxxxx'
```

Listings you create in the dashboard use the phone or WhatsApp number entered in the form.

## Future work (not in this MVP)

Shared reviews with moderation, a shared activity log, real in-person
verification, map/GPS discovery, notifications. Online payments are intentionally out of scope.
