# Deployment & Supabase Configuration Guide

## 1. Local / Single-Server Production Build
```bash
npm run install:all
npm run build
npm start
```
The backend serves the REST API and uploaded/sample assets on `PORT` (default `4000`), while the frontend builds to `frontend/dist`.

## 2. Connecting Supabase (Optional Cloud PostgreSQL & Storage)
1. Create a Supabase project at https://supabase.com.
2. Open the Supabase SQL Editor and run `supabase/schema.sql` to create all 15 tables, indexes, and Row-Level Security (RLS) policies.
3. Create a private storage bucket named `item-images`.
4. Add `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to `.env`.

## 3. Enabling Live Multimodal Vision & LLM AI (Optional)
1. Set `GEMINI_API_KEY` in `.env` (recommended: `GEMINI_MODEL=gemini-2.5-flash`) or `OPENAI_API_KEY`.
2. Restart the backend server. `GET /api/health` will report `aiMode: "gemini:gemini-2.5-flash"` instead of `local-heuristic`.

## 4. Enabling Email Notifications (Optional)
Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` in `.env`.
