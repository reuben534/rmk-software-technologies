# RMK Technologies — Portfolio & Business Website

React + Vite + TypeScript portfolio starter for Reuben Mokonyane Kgobe, using Supabase for projects, services and admin authentication.

## Included
- Responsive dark navy/electric blue portfolio with logo, animated hero, about, services, skills, portfolio filtering and WhatsApp contact
- Supabase-driven project/service reads with honest demo fallback cards if Supabase is not configured
- WhatsApp-only contact CTA; no contact form or inquiry collection
- Admin login via Supabase Auth and the `admin_users` allow-list; project and service create/edit/publish/delete
- SQL schema and RLS policies in `supabase/migrations/001_initial_schema.sql`
- SEO title/description, responsive menu and light/dark theme toggle

## Run locally
1. Install Node.js 20+.
2. `npm install`
3. Add the Supabase project URL and anon key to your local `.env` file.
4. `npm run dev`
5. `npm run build` for production verification.

## Supabase setup
1. Create a Supabase project.
2. Run the SQL migration in SQL Editor.
3. Create an administrator through Authentication > Users (use a strong password and disable public signups if appropriate).
4. Copy that user's UUID and insert it into `public.admin_users` using the commented SQL at the bottom of the migration.
5. Create a Storage bucket named `project-images`. Configure authenticated admin-only upload/delete policies, and public read access only if project images are intended to be public. This starter accepts image URLs in the admin project form; Storage upload UI is a next implementation step.
6. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in local `.env` and hosting environment settings.

## Security notes
- The service-role key must never be used in browser code or Vite env variables.
- RLS is enabled on all listed tables. The `admin_users` allow-list plus Supabase Auth is used to gate admin access.
- The admin dashboard checks the authenticated user against the `admin_users` allow-list. Supabase RLS remains the security boundary for all content operations.
- The dashboard supports project and service create, edit, publish/active status, and delete. Project image URLs can be entered manually; Storage upload is not implemented.
- Review Supabase policies and test with anon, normal authenticated, and admin accounts before launch.

## Deploy
### Vercel
Import the repository/ZIP into Vercel, framework preset Vite, build command `npm run build`, output directory `dist`; add the two `VITE_SUPABASE_*` environment variables. Add SPA fallback rewrite if required:
`{ "rewrites": [{ "source": "/(.*)", "destination": "/" }] }`

### Netlify
Build command `npm run build`, publish directory `dist`; configure SPA redirect in `public/_redirects` as `/* /index.html 200` and add environment variables.

## Personal details in this starter
- Reuben Mokonyane Kgobe
- Software Developer | Web Developer
- Moloto near Kwa-Mhlanga, Mpumalanga, South Africa
- Phone / WhatsApp: +27 61 489 3124
- Qualifications: Diploma in Systems Development; Advanced Diploma in Applications Development
- Developing websites since 2020

Replace the demo project cards with real work and add verified screenshots, GitHub links and live demos before public launch. No testimonials or unverified client claims are included.

## Contact behavior
The public website contacts you through WhatsApp only (`https://wa.me/27614893124`). No contact form or inquiry database is included. A direct WhatsApp link is the main contact conversion.
