# wegettinthisjob

> My own AI job-search system. Every morning it finds UK jobs, scores each one against my CV, hides the ones I can't realistically get, and tells me which of my projects to lead with when I apply.

![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js)
![Supabase](https://img.shields.io/badge/Data-Supabase-3ECF8E?style=flat-square&logo=supabase)
![Vercel](https://img.shields.io/badge/Hosted-Vercel-black?style=flat-square&logo=vercel)

## Why I built it

Job boards are noisy: half the "AI" jobs want five years of Python, and a lot of listings come from spammy repost sites. I wanted a feed with only the roles that fit me, plus a reason for each one.

## How it works

1. **Find:** a daily Vercel Cron job searches several role lanes (AI automation, AI enablement, marketing, e-commerce and fashion + AI, graduate roles) through official job APIs only. No scraping.
2. **Filter:** keeps only UK roles that are remote or commutable from Manchester, from trusted boards or the company's own careers page. Spam aggregators are blocked.
3. **Score:** matches every ad against my CV's skills. "Nice to have" sections don't count against me. Dealbreakers (coding-heavy, senior, 4+ years required, gig work) are hidden.
4. **Pitch:** each job gets a "Lead with" line naming which of my projects to talk about.
5. **Track:** a minimalist site with Matches, a Tracker (To apply › Applied › Interview › Offer) and a "Skills to learn" list built from the gaps across all my matches.

## Security

- The site is private behind Vercel Authentication.
- Database tables have row-level security and no public access. Reads and writes only go through Postgres functions that check a hashed secret token.
- Secrets live only in Vercel environment variables. The free API quota is protected by a cooldown on manual searches.

## Stack

Next.js 15 · TypeScript · Supabase (Postgres, RLS, security-definer RPCs) · Vercel (hosting + Cron) · JSearch API

Built with Claude Code.
