# THE LOST & FOUND DETECTIVE

> **"Lost Something? Let AI Find It."**
> An end-to-end, multi-agent AI campus investigation platform that analyses item photographs, semantic descriptions, campus proximity, and confidential ownership clues to reunite students with their belongings safely.

---

## Key Capabilities

- **5-Agent AI Architecture**:
  1. **Image Detective**: Extracts primary object, category, colours, brand, visual features, and feature embeddings (supports Gemini Vision API with transparent `local-heuristic` fallback).
  2. **Description Detective**: Evaluates semantic similarity with domain synonyms and detects explicit attribute conflicts.
  3. **Location & Time Investigator**: Uses campus proximity graphs, Haversine coordinates, and temporal decay.
  4. **Ownership Verification Agent**: Generates non-public verification questions and evaluates answers without exposing confidential details.
  5. **Notification & Recovery Agent**: Dispatches in-app & optional SMTP email alerts and coordinates physical handover.
- **Hackathon Presentation Mode**: One-click **"Run AI Investigation Demo"** on the Landing Page executes the live 5-agent pipeline across 3 contrasting campus scenarios.
- **Privacy & Security**: Role-based access control (`student`, `coordinator`, `admin`), masked previews for sensitive items (ID Cards, Wallets), rate limiting, file upload validation, and full audit trails.
- **20 Connected Pages**: Complete workflows for students, finders, coordinators, and administrators.

---

## Quick Start (Local Development)

1. **Install dependencies**:
   ```bash
   npm run install:all
   ```
2. **Configure environment** (optional — works out-of-the-box in transparent Local/Demo AI mode):
   ```bash
   cp .env.example .env
   ```
3. **Run Backend API & Frontend Vite Dev Server**:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:4000/api/health`

## Hackathon Demo Credentials

All seeded demo accounts use password: **`Detective@2026`** (one-click buttons are also on `/login`):
- **Student**: `aarav.sharma@campus.edu`
- **Lost & Found Coordinator**: `coordinator@campus.edu`
- **Administrator**: `admin@campus.edu`

---

## Documentation

- [System Architecture, Multi-Agent Workflow, ERD & API Docs](./docs/ARCHITECTURE.md)
- [Deployment & Supabase Setup Guide](./docs/DEPLOYMENT.md)
- [Supabase PostgreSQL + RLS Schema](./supabase/schema.sql)
