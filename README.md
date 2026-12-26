# Mataji Travels

Premium, responsive travel website for Mataji Travels, Visakhapatnam, Andhra Pradesh.

**Tagline:** Your journey, our blessings.

## Technology
- HTML5, CSS3 and vanilla JavaScript (ES modules)
- Supabase Auth, Postgres and Storage
- Supabase JavaScript client loaded from jsDelivr
- Google Fonts: DM Sans and Manrope

## Included pages
- `index.html` — public website, destinations, trips, fleet, gallery and enquiry form
- `admin.html` — administrator sign-in and content dashboard
- `styles.css` — responsive, mobile-first design
- `app.js` — public Supabase data and WhatsApp enquiry hand-off
- `admin.js` — admin content management and enquiry viewing
- `config.js` — current Supabase project URL, publishable key and WhatsApp number
- `config.example.js` — configuration template

## Supabase connection
The website is configured for the Mataji Travels Supabase project in the Mumbai region. The database already has the public content tables, admin allowlist, enquiry table, RLS policies and public `media` storage bucket configured.

The browser uses only the Supabase publishable key. **Never add a service-role key to frontend code.** Database Row Level Security is responsible for restricting administrative data and writes.

### Admin setup
1. In Supabase Authentication, create/invite the administrator user.
2. Ensure the same email is present in the `public.admins` allowlist.
3. Sign in at `/admin.html`. Protected database operations remain enforced by RLS.

Do not create customer accounts. Customers submit a trip enquiry and continue the conversation through WhatsApp; this site does not take online payments.

## Run locally
Use VS Code Live Server or another static HTTP server. Do not open the HTML file directly from the filesystem because JavaScript modules require an HTTP origin.

## Deploy
Deploy the repository root as a static site using Cloudflare Pages, Netlify or another CDN-backed static host. No build command is required; the output directory is the repository root.

After deployment:
- Add your custom domain and enable HTTPS.
- Test enquiry insertion and WhatsApp hand-off.
- Test administrator sign-in and content management.
- Confirm that anonymous users cannot read enquiries or change content.
- Keep image files optimized and use CDN caching for static assets.

## High traffic
A static frontend behind a CDN is a good starting point for large visitor spikes. However, 100,000 simultaneous visitors cannot be promised by source code alone. Capacity depends on CDN delivery, database plan and connection limits, query patterns, caching, image bandwidth and realistic load testing. Enquiry submissions should be load-tested separately from cached page views.
