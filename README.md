# wegettinthisjob

Chalie's private job radar.

- `lib/pipeline.ts` + `app/api/cron`: runs daily on Vercel Cron. Pulls jobs from official APIs only (Adzuna, Reed, and JSearch for Google for Jobs, which covers LinkedIn, Indeed and Glassdoor), scores each job against the CV in `lib/profile.ts`, and saves matches to Supabase.
- `app/`: the minimalist Next.js site on Vercel, behind a password.

## Security
- No scraping. Every source is an official API used within its free plan.
- The database tables have RLS on and no public access. Reading and writing only works through functions that check a secret token.
- Secrets live only in Vercel environment variables, never in the repo. The daily job only runs when called with the cron secret.
- The site requires a password, sets an httpOnly secure cookie, rate-limits logins, blocks cross-site requests, and tells search engines not to index it.
