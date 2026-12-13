# Adrover website

A complete React + TypeScript conversion of the supplied Adrover designs, using Vite.
The site contains Home, Pricing, Contact us and an authenticated client workspace
with saved campaigns, recorded playback, creative previews, account profile and
payment history. The administrator workspace includes a backend-backed driver
directory; other administrator demo data remains browser-local.
This project is a separate copy; the original design folder is unchanged.

## Run locally

Install [Node.js](https://nodejs.org/) 24 LTS (minimum supported: 22.12) and open a terminal in this folder:

```powershell
# Open PowerShell in this checkout, then run:
npm ci
npm run dev
```

Open the local URL printed by Vite (normally `http://127.0.0.1:5173`).
Do not double-click the HTML files: React/TypeScript must be served by Vite or built first.

```powershell
npm run typecheck
npm run build
npm run preview
```

The production output is `dist`. The preview URL is normally `http://127.0.0.1:4173`.
All pages have clean URLs such as `/register/`, `/pricing/`, and `/dashboard/`.
Legacy `.html` links still work and are normalized to their clean URLs while preserving
query strings and fragments. The static host must serve `index.html` as the default
document for directories.
The nonproduction Azure App Service workflow deploys the contents of `dist`, not
the source HTML or TypeScript. Its build sets `VITE_API_BASE_URL` to the
nonproduction Azure backend. Change this value in the workflow if the backend
origin changes; Vite embeds it at build time. The backend must allow the
frontend origin through CORS.

## Pages and source

| URL                   | React source                   | Purpose                                   |
| --------------------- | ------------------------------ | ----------------------------------------- |
| `/`                   | `src/pages/Home.tsx`           | Three-section landing page                |
| `/faq/`               | `src/pages/Faq.tsx`            | Dedicated expandable FAQ page             |
| `/pricing/`           | `src/pages/Pricing.tsx`        | Video preview and illustrative calculator |
| `/register/`          | `src/pages/Register.tsx`       | Video selection and advertiser registration |

`/register/` creates the Client account and campaign draft together. The video
and banner upload immediately after sign-in. Saved campaign status and next steps
appear in the signed-in **Client Dashboard**, not on the public homepage. If the
client leaves, sign in and open **Pick up where you left off → Continue review**
(or **Continue setup** if files still need uploading).
The campaign opens in a popup on the dashboard, not on the registration page.
**My advertisements** and older draft links lead to the same dashboard popup.
The dashboard also has **Back to homepage**, which keeps the client signed in.
Draft progress restores across devices; only files whose uploads did not finish
need to be selected again. Campaign settings are edited in the summary beside
registration and review. Review changes autosave; closing the popup
saves pending edits before updating the campaign card. The popup shows save
failures and lets you retry or discard unsaved changes. On Review, choose the requested start
date and accept the terms before continuing to payment. Creating a draft or
uploading files does not charge the client.
New advertisers request a six-digit email verification code in the account form,
verify it inline and submit it when creating their account. The form shows an
expiry countdown and checks email and mobile availability when each field loses
focus, even before email verification. Changing the email or code requires verification
again. Existing accounts continue to sign in as before. Deploy this frontend
only after the backend send, verify and contact-check endpoints, database migration and Zoho
transactional SMTP settings are ready; see the backend API documentation. This
verifies the email address, not the mobile number. Client login also offers
email-code password recovery, checking for an active client before offering to send
a code. It requires the updated backend password-reset endpoints, the email OTP
database migration, and configured transactional SMTP. This check exposes account
eligibility, so protect the public endpoint against abuse.
MP4/MOV videos must be non-empty, browser-playable, have a readable finite duration
and be at most 100 MB. The old `pricing.html#registration` URL redirects to
`/register/`; Pricing remains a separate calculator and video-preview page.

Contact enquiries are saved in the backend before the admin notification email is
sent. The form distinguishes a saved enquiry from a failed notification or test-mode
simulation. Apply the backend enquiry migrations and configure `Smtp:AdminEmail`
and SMTP settings before deployment; see the backend API documentation.

| URL                   | React source                   | Purpose                                   |
| --------------------- | ------------------------------ | ----------------------------------------- |
| `/contact/`           | `src/pages/Contact.tsx`        | Campaign handoff and local enquiry draft  |
| `/login/`             | `src/pages/Login.tsx`          | Client email and password login            |
| `/dashboard/`         | `src/pages/Dashboard.tsx`      | Account campaign overview and saved setup |
| `/profile/`           | `src/pages/Profile.tsx`        | Current account and saved name            |
| `/create-ad/`         | `src/pages/CreateAd.tsx`       | Campaign submission and creative upload   |
| `/advertisements/`    | `src/pages/Advertisements.tsx` | Owned campaign list and filters           |
| `/view-ad/?id=...`    | `src/pages/ClientViewAd.tsx`   | Real campaign, creative and playback history |
| `/payments/`          | `src/pages/Payments.tsx`       | Account payment history and CSV export    |
| `/admin-login/`       | `src/pages/AdminLogin.tsx`     | Separate website-admin demo sign-in       |
| `/admin/`             | `src/pages/AdminPortal.tsx`    | Clients, enquiries, cabs and ad approvals |
| `/driver-login/`      | `src/driver/DriverLogin.tsx`   | Driver sign-in                            |
| `/driver/`            | `src/driver/DriverApp.tsx`     | Driver workspace                          |

### Website administrator and drivers

With `VITE_API_BASE_URL` configured, sign in at `admin-login.html` using an
existing SuperAdmin account. The separate admin session is stored in
`sessionStorage`. Without an API URL the admin preview uses a browser-local
session and cannot manage the driver directory.

The **Unfinished registrations** tab (`admin.html?section=unfinished-registrations`)
lists clients with saved ad-registration drafts that have not completed payment,
not every unpaid campaign. Search by client contact or campaign and open
**Messages & follow-up history** to save an internal note, schedule the next
follow-up, or send email/SMS to the client's saved contact. History is shared
between administrators and also appears on the client detail page after payment.
This feature requires the updated backend and a SuperAdmin session; there is
no browser-local fallback or automatic outreach. History uses existing audit
storage, so no additional database migration is needed.

Email requires the backend's existing `Smtp` settings. SMS additionally requires
`Msg91:AuthKey`, `Msg91:FollowUpTemplateId` and
`Msg91:FollowUpMessageVariable`, matching an approved MSG91/DLT template, and a
valid Indian client phone number. Configure secrets on the backend, not in Vite.
Simulation mode does not send client messages. **Accepted** means the provider
accepted the request, not confirmed delivery. For **Pending** or **Unknown**,
check history and the provider before resending; retrying an unchanged request
in the same form reuses its request ID to prevent duplicate sends.

The admin overview shows client, enquiry, cab and pending-ad counts.
SuperAdmins can create another SuperAdmin from the overview, create clients on
the Clients page, and open a client account from its detail page using their own
admin password. Client access opens in a separate tab for up to 15 minutes; the
banner identifies the client and offers an explicit end-session action. The admin
can create the client's campaign and upload its creative. At payment, the admin
can record cash already received or generate a Razorpay payment link that is
saved and emailed to the client. A saved link can be reopened and its payment
status refreshed; an unconfirmed email can be retried using the same link.
SMTP acceptance does not guarantee delivery, and retrying an unconfirmed email
may send it more than once.
Client creation also captures business/brand and preferred service area.
Client access and attempted changes are audited; changing the client's password
requires the admin password again and revokes existing client refresh tokens.
New SuperAdmins have full admin permissions. The creating admin must securely
share the initial password; no invitation is sent. These actions require the
updated backend and its client-access migration, and are not available in
browser-local demo mode.
In **Ad approvals**, open a backend campaign to review its details and approve
or reject it. Admin creative previews are not available. The **Reject campaign**
button opens a confirmation dialog for the reason and refund acknowledgement.
Rejecting a paid, not-yet-started campaign requests a full Razorpay refund for
each captured online payment; unpaid campaigns need no refund. Cash-paid
campaigns cannot be rejected until the cash is returned outside the system and
a SuperAdmin records the manual refund with a reference.
Enter a reason and confirm before submitting. View the campaign again to refresh
refund status; `Pending` is not yet processed, and `Unknown` must not be retried
outside the original action. Repeating the same rejection uses the same Razorpay
idempotency key. A failed refund with a Razorpay refund ID requires reconciliation
in the Razorpay dashboard. A previously open payment can still be captured after
rejection and is then automatically submitted for refund when reconciled.
Configure the backend Razorpay credentials and refund webhooks as documented in
the backend API documentation; this does not send an automatic client notification.
All admin tables have independent pagination with First/Previous/Next/Last,
a row-range count and a rows-per-page selector (10, 25 or 50). The overview's
review table starts with five rows. Search and reply/date filters apply to all
records before pagination and reset the page; shrinking results clamp to a valid
page. Client and enquiry lists load all backend pages, so later records remain
searchable. Unfinished-registration clients and their draft tables paginate
independently. Admin playback tables paginate without changing map/chart totals;
client and driver pages are unchanged.
Under Cabs & drivers, create and edit database-backed drivers, including their
screen ID. Generate and share the password before saving: only a one-way hash
is stored and it cannot be viewed again. Generated passwords use short parts
of the driver's name, vehicle number and phone plus random characters, and
are at most 20 characters. Regenerate it when necessary.
Drivers sign in at `driver-login.html` with their mobile number and password.
Driver profiles persist address, language and private photos. Dashboard,
assigned schedules, playback history, earnings, payouts, notifications and
support tickets use the backend. Under a cab's **View details → Driver
operations**, administrators assign campaigns with INR-per-play rates, record
independently verified playback, schedule/update payouts, send notifications
and respond to support tickets. Each assignment covers one UTC day; form
timestamps are entered locally and sent as ISO UTC. Rates are immutable.
Payouts are ledger records only: transfer funds separately, then record the
external payment reference. Device connection is unverified until a heartbeat
integration exists. Backend setup requires
`database/migrations/20261124-driver-operations.sql` after the driver directory
script and configured private Azure Blob Storage for photos/attachments.
It also shows total ads across every client/status and total revenue till date
from the shared sample billing records. Revenue counts successful campaign
payments minus refunded campaign amounts, excluding wallet top-ups, pending
payments, future-dated records and unpaid ad approvals. The current sample net
revenue is INR 282,500; it is illustrative, not actual collected money.
Total ad plays sums delivered plays across every ad, not assigned play targets.
The shared ad detail overview shows pending plays as the play target minus
delivered plays, clamped to zero, alongside delivered plays and the play target.
Pending approval targets are requested, not confirmed delivery commitments.
The dashboard includes a net revenue bar chart and an ad-status donut
chart, both calculated from the same records as the totals. Chart entrances and
bar animations run briefly and respect reduced-motion preferences.
Shared UI styling uses layered card shadows, consistent rounded panels, clearer
table typography and the home page's shared green, yellow, paper and sage
palette across admin and advertiser screens. Active ad-list filters use yellow,
and decorative campaign thumbnails stay within the brand palette; semantic
status and warning colors remain distinct. Shared UI styling includes
table typography, highlighted form focus states and short button/disclosure
transitions. Additional card entrances and disclosure animations are enabled
only when reduced motion is not requested; content and controls are never held
behind an animation.
The shared Graph period filter updates both ad plays and revenue: Yearly shows
10 calendar years, Monthly shows 12 calendar months, Weekly shows four
Monday-based calendar weeks, and Daily shows 30 days. All include the current
partial period in UTC and retain zero periods. Wide charts scroll inside their
panels on smaller screens. The ad plays chart includes a selected-period total.
Its explicitly illustrative delivery history reconciles
to the existing sample ads' 148,250 total plays as of 5 November 2026. Records
after the current date are excluded. New campaigns and approval targets add no
plays without delivery history; this chart does not infer dates from totals or
represent live telemetry.
Every shared-layout page includes a brief decorative Adrover cab-and-ad-screen
entrance in the corner. It never blocks input, covers the page or holds content
behind a loading timer. It is an entrance effect, not a network progress indicator;
it removes itself after animation and is omitted for reduced-motion preferences.

Visible navigation and action labels use normal product terminology (Sign in,
Sign out, Approve ad) instead of repeated demo badges. This is a presentation
cleanup, not a backend upgrade: admin sign-in remains a browser-local demo.
Client sign-in uses the backend password endpoint. Financial, testimonial
and fictional fleet disclosures remain visible; exported reports remain
explicitly marked as illustrative.
Navigate
Clients → View client → View details to inspect a client's advertisements using
the same overview, creative concept and status bar as the advertiser. The clients
list includes sample brands and demo advertisers who sign in on this browser.
New ads retain their creator's sign-in email so they appear under that client.
Legacy ads without an owner are grouped by brand; sample ads remain visible to
advertisers as before. Profile changes appear in the associated admin client view.
Client info includes the advertiser's account name, business name, contact email,
phone, primary service area and advertiser type. Sign-in email is displayed
separately from the editable contact email. Missing saved profiles are explicitly
identified rather than filled with invented profile details.

Enquiries contains fictional examples plus entries explicitly saved using
**Save demo enquiry for admin** on Contact us. The existing draft download remains
separate and does not create an admin enquiry. Cabs & drivers is a searchable
read-only directory with fictional driver names, placeholder phone numbers,
example.com emails, demo car identifiers, model, route and availability.
Client and enquiry lists use searchable tables, consistent with the ad and cab
directories. Each cab row includes View details, opening the driver's contact,
vehicle, service area and availability information; direct loads and refreshes
preserve the selected record.
Enquiries have amber Awaiting reply and green Replied badges, plus expandable
internal notes and follow-up controls. Total, Awaiting reply and Replied summary
counts act as keyboard-accessible filters and combine with search. Counts always
cover all enquiries, while the result count reflects active filters; clear filters
restores the full list. Saving a reply status immediately updates counts and
removes the row from a status-filtered list when it no longer matches.
Mark Replied after contacting the client;
the control sends no message. Notes are appended with the admin email and timestamp,
and status changes record their last editor. These records persist in local storage
and are available to other admin sign-ins in the same browser only, not across
devices. They are not a trusted server-side audit trail.

For browser-local demo ads, open a pending ad from its client, review its
overview, assign positive whole-number plays and a positive total INR amount
(maximum two decimal places), confirm review, then approve. Approval is saved
locally with reviewer email and timestamp, changes the status to **Approved**,
and is visible after reloading the advertiser's list/details/dashboard. It does
not start the campaign or collect a payment: payment and scheduling remain pending.
Repeated approval is blocked. Storage/validation failures are shown explicitly.
Approval records are editable by the browser user and are not a trusted audit log.

All demo records stay in this browser/origin. They are not shared across devices,
and clearing site data removes them. Do not enter real client/driver information.
Production use requires server-side authentication, role enforcement, a database,
trusted audit logging, creative storage/review and payment/scheduling services.

`src/components` contains the shared layout and interactive components.
`src/lib/campaign.ts` is the shared typed calculation and query-string validation.
`src/styles.css` preserves the supplied responsive design.
`public/assets` contains the cab photograph used by the landing page and video preview.

The dashboard's Recent advertisements table links each campaign to its details
with a View details button. The dashboard omits route distribution, and the
portal menu contains Dashboard, My advertisements, Payments & history and Profile.
Campaign creation remains available through the Create new ad page buttons. The
details page keeps the campaign overview and creative preview. Admin ad details
also include a date-filtered schematic map with one simulated playback marker for
each campaign cab and a matching car/location/time table. These calculated route
locations are illustrative and are not live GPS or verified playback telemetry.
Its compact status bar shows campaign status and schedule progress. Active ads
show remaining days, pending ads show requested days without implying the campaign
has started, and completed ads show a finished schedule. Sample schedule values
are illustrative rather than a live countdown.
Portal headings and summary cards use brief staggered entrance effects, with
soft card highlights and table-row hover/focus feedback. Reduced-motion settings
disable these entrance effects; content remains visible without animation.
The client profile reads `GET /api/Users/me` and saves the supported account-name
field through `PUT /api/Users/me`. Email and phone are read-only; unsupported
business fields are not presented as saved account information. Payment history
reads `GET /api/Payments/history` with pagination and exports displayed records.
No sample payments, invented account balances or tax invoices are shown.

The home page includes reference-inspired feedback cards with sample ratings
and initial avatars, plus a three-column footer with quick links and Hyderabad
contact information from the supplied design. Testimonials, named endorsements,
performance claims and contact details remain unverified and require confirmation
before publication. No social links are invented for unprovided profiles.

The landing page introduces Adrover, explains the planned video-upload process
in three side-by-side desktop steps (stacked on phones), and presents a clearly
labeled sample testimonial layout. The shared desktop and mobile navigation
contains Home, Pricing, Contact us and Log in. Footer FAQ links on all pages open
the dedicated `faq.html` page; FAQs are no longer embedded in the home footer.
Footer quick links contain only Login, FAQ, How it works and Contact us.
Client sign-in uses the registered email as the username and posts the password to
`/api/v1/auth/client-login`. For local development, set
`VITE_API_BASE_URL=https://localhost:7100` in `.env.development.local` and restart
`npm run dev`. Use the backend origin only, not `/swagger/index.html`. Trust the
backend's HTTPS development certificate (`dotnet dev-certs https --trust`) if needed.
For other environments, set `VITE_API_BASE_URL` to their backend origin; when unset,
requests go to the website's origin. The backend must allow the website's origin
through CORS. An active Client account must already exist in the backend. Tokens are
stored in session storage and cleared on sign-out. The Create Ad page now creates a
campaign through `POST /api/Advertisements`, then uploads the selected MP4 or
MOV through `POST /api/Advertisements/{id}/upload-video` and the optional banner
through `POST /api/Advertisements/{id}/upload-image`, using the client token.
Upload retries reuse the saved campaign; a banner-only retry does not upload the
video again. Pending file details survive a refresh in the same tab. In a new
session, open the campaign details to add any missing creative. Uploading does not
collect a payment. Created campaigns appear in My advertisements and the dashboard.
The client campaign list loads all pages of `GET /api/Advertisements/my-ads`.
Overview metrics and the 14-day UTC activity chart use `GET /api/ClientDashboard/summary`.
Cab activity counts distinct vehicles with recorded plays, not requested cab slots.
Campaign details use owner-checked `/api/ClientDashboard/campaigns/{id}/creative`
for 15-minute private preview URLs and `/playback` for date-filtered recorded plays
with pagination. No fabricated locations or sample charts are used in client views.
Missing data, load failures and empty results have separate visible states.
Campaign planning uses a 10-hour operating day and includes the start date in daily
allocation; available slots may use a house ad after completion. Delivery and
scheduling are not guaranteed. When supplied by the backend, campaign details
show content processing, scheduling readiness, first playback date and setup validation; started or
non-editable campaigns cannot have their settings edited in the client interface.
A missing video can still be uploaded after payment before playback, subject to
server validation; processing state is shown only when returned by the backend.
When the backend
returns a setup validation message and playback has not started, campaign details
offer a new start date from tomorrow in India. The server decides whether the
reschedule is allowed; it may reject prior provider submissions or playback.
Older DTOs without these fields keep their existing behavior. The admin approval
view can review backend campaigns, but is not a live scheduling console.
Deploy the updated backend before the frontend; restart an existing local debug
session to load the new controller endpoints. Existing local branding,
system fonts, and a cropped cab image from the supplied visual reference are used.
The reference-inspired design includes a photo-backed hero, yellow headline
underline, circular step icons, and an anchored services strip. The cab scene is
stored in `public/assets/hyderabad-cab-hero.jpg`; headings, navigation, buttons,
and steps remain live HTML, not a screenshot of the page. Unverified play-count,
QR-offer, and WhatsApp-service claims are not presented as available features.

All pages share the same capitalized wordmark, primary navigation,
campaign-button destination, footer links, palette and eyebrow styling.
Supporting pages use compact, left-aligned headings; the home hero intentionally
retains its larger marketing treatment.

The hero screen contains an SVG sample ad with six two-second scenes,
brief crossfades and subtle route motion, without a loader or progress bar.
All scenes are rendered immediately; the two-second interval controls rotation,
not network loading. The overlay and photograph
share one coordinate system so they stay aligned on every viewport. A pause/play
button controls all ad motion; reduced-motion preferences show a static first
scene instead. No video service, external requests, or real offers are involved.
The three process cards show all previews, guidance and checklists immediately,
without clicking or expanding. Connected, equal-height desktop cards illustrate
story creation, a video screen, and a cab travelling along a road. Each card plays
a brief, single-pass animation while in view: floating screens, pulsing accents,
and a moving cab. There is no Pause motion button; offscreen cards pause
automatically. Reduced-motion
preferences disable the animation; browsers without IntersectionObserver show
the complete static content. The walkthrough never simulates an upload or approval.
The QR/WhatsApp panel embedded in the source photo is covered by an opaque
screen backdrop, with the animated creative centered across the screen instead.

Scroll-driven CSS animations progressively reveal content in supporting browsers.
Other browsers display the content normally, and reduced-motion preferences disable
animations and smooth scrolling. Content is rendered immediately, not fetched as
you scroll. The reference URL `https://adonwheelz.com/` was retrieved for context;
its live animation behavior was not verified through the text-only fetch.

Before launch, replace the explicitly labeled sample quotes with approved customer
testimonials. Server-side video delivery remains a planned service:
the existing contact form only downloads a local enquiry draft.

### Campaign studio

The home-page Request a callback action opens `contact.html`, using the existing
contact enquiry form rather than an inline form or campaign setup. Local saving
and draft downloads retain the contact form's existing behavior; live callback
delivery still requires a backend.

On `pricing.html`, visitors can select an MP4
or MOV file (up to 100 MB), play it inside the cab-screen mockup and adjust the
existing pricing calculator. Video uses `object-fit: contain` to preserve its
aspect ratio and supports native seeking, sound and full-screen controls.
Playback starts only on request and is initially muted. The page links to
registration; preview media is not transferred and must be selected again there.

Video selection is local, not a server upload: object URLs are revoked when the
file is replaced, removed or the component unmounts. Refresh/navigation clears
the video. Unsupported formats, empty/oversized files and decoding errors are
shown explicitly. The estimate passes to `contact.html` and is included in the
submitted enquiry; video data is not included. Pricing is illustrative, and
preview playback does not guarantee compatibility with the physical fleet screens.
A small cab follows the mouse across pages without replacing the native cursor.
It hides over form fields and video controls, during keyboard navigation, and on
touch devices or when reduced motion is enabled.

The pricing calculator and campaign setup use daily plays in increments of
1,000. Pricing does not ask visitors to choose a cab count, and its estimate can
be carried into an enquiry; the selected preview video is not transferred.
Older unpaid drafts retain their saved values but must be corrected to a multiple
of 1,000 before checkout. Existing payment orders and historic enquiry links
retain their original amounts.
A "Before you book" note explains taxes, availability and video selection.

Each root HTML file is a small entry point for the same React application, not an embedded legacy page.
Vite emits all three HTML entry points. Normal relative links preserve the current URLs,
query parameters and section anchors. `base: "./"` makes bundled assets work at both the
domain root and any repository subpath. No SPA rewrite, custom 404 redirect, router dependency,
hard-coded username or repository name is needed. Direct loads and refreshes work on GitHub Pages.

## Publish to your personal GitHub Pages

Nothing has been uploaded or deployed for you. Use the following steps when ready.

1. Sign in to your personal [GitHub](https://github.com/) account. Create a new **public**
   repository, for example `adrover-website`. For the terminal steps below, leave the new
   repository empty (do not initialize a README, license or gitignore).
   Public repositories can use GitHub Pages on GitHub Free; private-repository availability
   depends on your plan.
2. Install [Git](https://git-scm.com/) if needed. In this project folder run the commands below,
   replacing `YOUR-USERNAME` and `YOUR-REPOSITORY` with your actual values.
   The `.gitignore` excludes dependencies, build output, test output and local environment files.
   Commit the source, `package-lock.json`, `public` assets and `.github` folder.

   ```powershell
   git init
   git add .
   git commit -m "Add Adrover React TypeScript website"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
   git push -u origin main
   ```

3. In the repository, open **Settings > Pages > Build and deployment**.
   Set **Source** to **GitHub Actions**. Enable Actions if GitHub asks.
4. Open **Actions > Deploy Adrover to GitHub Pages**. If the initial push ran before Pages
   was enabled, use **Run workflow** on `main` or rerun the failed deployment.
5. Wait for the build and deploy jobs to succeed. The workflow installs locked dependencies
   with `npm ci`, checks TypeScript, builds all pages and deploys `dist`.
6. Open the URL shown in **Settings > Pages** or the deployment job:
   `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`.
   Other pages work directly, for example
   `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/pricing.html`.
   If your repository is named `YOUR-USERNAME.github.io`, the site is at
   `https://YOUR-USERNAME.github.io/` instead. Neither setup requires a code change.
7. For updates, edit the source, run `npm run build`, commit and push to `main`.
   The workflow deploys again automatically. If you choose a different default branch,
   update `on.push.branches` in `.github/workflows/deploy-pages.yml`.

You can alternatively publish this folder with GitHub Desktop to a new personal repository.
Include hidden `.github` and `.gitignore` files, then follow the Pages settings above.
Do not upload `node_modules` or rely on GitHub rendering source HTML from the repository view.
GitHub Pages serves the deployed build, not the TypeScript source.

## Browser checks

```powershell
npx playwright install chromium
npm run build
npm test
npm run format:check
```

Tests serve the built site under `/adrover-test/` to exercise GitHub-style repository paths.
They cover all three pages and refreshes, desktop/mobile layouts, landing sections,
calculator validation and safe numeric bounds, query handoff, invalid query values,
local video playback, draft downloads and mobile navigation.
The tests use port 4173; stop conflicting local servers first.
No tests submit enquiries or contact outside services.

Use `npm run format` to format source and configuration.

## Deliberate limitations before a business launch

- The calculator estimates total plays as plays per day × campaign days, at INR
  0.30 per 30-second play. The minimum 1,000 plays per day × 7 days equals 7,000
  estimated plays and INR 2,100. The pricing page does not ask for a cab count;
  the existing estimate contract retains a default value which does not affect
  the price. It is an illustration, not a quotation or reservation. Taxes and
  final placement details apply at checkout; availability and delivery
  commitments require confirmation.
- Contact fields download a local text draft only. Registration and Create Ad use
  the backend for campaign creation and video uploads. Registration also uploads
  its banner and verifies payment through the backend. The sample admin portal
  remains browser-local.
- Verified phone, WhatsApp, email, address and business hours remain explicit placeholders.
  Add real, approved details and publish Privacy and Terms before a business launch.
- Confirm pricing, screen specifications, creative rules, fleet availability and reporting.
  External reference sites are not endorsements or verification of service claims.
- The project uses only bundled local assets and system fonts. Review your rights to all
  supplied content before making your GitHub repository public. No license grant is
  invented for your business materials.
"# adrover-demo"
"# adrover-demo"

## Razorpay payments

Registration uses the backend Razorpay configuration, not `VITE_RAZORPAY_KEY_ID`.
For testing, configure Razorpay test credentials on the backend. Checkout reuses
the order for the campaign and checks its status before reopening; only a verified
capture sends the campaign for review. Refunds require separate processing.
Apply the backend's `database\migrations\20261118-registration-drafts.sql` to an
existing database before running the updated backend, then use the updated frontend.

## Driver portal

`driver-login.html` (mobile number + OTP) and `driver.html` (hash-routed app:
`#/home`, `#/ads`, `#/earnings`, `#/vehicle`, `#/profile`, `#/notifications`,
`#/report`, `#/issues`, `#/help`) live in `src/driver`. Set `VITE_API_BASE_URL`
to the Adrover backend. When it is empty the portal runs in demo mode with
sample data from `src/driver/demo.ts` and accepts OTP `123456` for any 10-digit
number. With a backend URL set there is no mock data: every screen shows a "Missing
service" message naming the endpoint if the backend does not provide it.

Languages (English, ??????, ??????) are JSON files in
`src/driver/locales/<lang>/<namespace>.json`; add a key to all three languages.
The preference is saved with `PUT /api/v1/drivers/language` and loaded from
`GET /api/v1/drivers/profile` (`preferredLanguage`: `en` | `te` | `hi` | null).

Endpoints used (all under `/api/v1/drivers`, JWT bearer, `Accept-Language` sent):
`POST auth/otp/request`, `POST auth/otp/verify` (`{accessToken}`), `GET|PUT profile`,
`POST profile/photo`, `PUT language`, `GET dashboard`, `GET advertisements/today`,
`GET advertisements/history?from&to`, `GET earnings?period`, `GET payments?period`,
`GET payments/{id}`, `GET vehicle`, `GET notifications` (`{items, unreadCount}`),
`PUT notifications/{id}/read`, `GET|POST issues` (multipart, `Idempotency-Key`),
`GET issues/{id}`, `POST issues/{id}/confirm`, `POST issues/{id}/reopen`.
Response shapes are the types in `src/driver/api.ts`.
