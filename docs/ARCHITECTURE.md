# Architecture, Diagrams & API Reference

## 1. System Architecture Diagram

```mermaid
flowchart LR
  UI["React + Vite + Tailwind UI (20 Pages)"] -->|REST + JWT| API["Node.js Express API"]
  API -->|SQL| DB[("SQLite (Local) / Supabase PostgreSQL")]
  API -->|Files| Store[("Local Uploads / Supabase Storage")]
  API --> Engine["Central Intelligent Matching Engine"]
  Engine --> A1["1. Image Detective"]
  Engine --> A2["2. Description Detective"]
  Engine --> A3["3. Location & Time Investigator"]
  Engine --> A4["4. Ownership Verification Agent"]
  Engine --> A5["5. Notification & Recovery Agent"]
  A1 -.->|Optional| Gemini["Gemini Vision / OpenAI"]
  A5 -.->|Optional| SMTP["SMTP Email Server"]
```

## 2. Multi-Agent Workflow Diagram

```mermaid
sequenceDiagram
  participant User
  participant API as Express API
  participant Engine as Matching Engine
  participant Img as Image Detective
  participant Desc as Description Detective
  participant Loc as Location & Time
  participant Ver as Verification Agent
  participant Notif as Notification Agent

  User->>API: Submit Lost/Found Report + Photos
  API->>Engine: Trigger Investigation Pipeline
  Engine->>Img: Analyse visual attributes & embeddings
  Img-->>Engine: Structured Image Analysis
  Engine->>Desc: Compare descriptions & detect conflicts
  Desc-->>Engine: Semantic + Attribute Scores
  Engine->>Loc: Evaluate campus proximity & time gap
  Loc-->>Engine: Location & Time Scores
  Engine->>Engine: Compute Weighted Confidence (35/25/20/10/10)
  Engine->>Ver: Prepare non-public verification challenge
  Engine->>Notif: Dispatch in-app/email match alert
  Notif-->>User: Match Notification + Secure Claim Link
```

## 3. Database Relationship Diagram (15 Tables)

```mermaid
erDiagram
  users ||--|| profiles : has
  users ||--o{ lost_items : reports
  users ||--o{ found_items : submits
  users ||--o{ notifications : receives
  campus_locations ||--o{ lost_items : locates
  campus_locations ||--o{ found_items : locates
  lost_items ||--o{ item_images : has
  found_items ||--o{ item_images : has
  item_images ||--o{ image_analysis : analysed_by
  lost_items ||--o{ ai_matches : candidate
  found_items ||--o{ ai_matches : candidate
  ai_matches ||--o{ agent_activity : logs
  ai_matches ||--o{ claims : initiates
  claims ||--o{ verification_questions : asks
  claims ||--o{ verification_answers : collects
```

## 4. API Endpoint Documentation

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check & active AI mode |
| `POST` | `/api/auth/register` | Public | Register student account |
| `POST` | `/api/auth/login` | Public | Login & receive JWT |
| `GET/PUT` | `/api/auth/me`, `/api/auth/profile` | Auth | View or update user profile |
| `GET` | `/api/items` | Optional | Search & filter lost/found items (privacy masked) |
| `POST` | `/api/items/lost` | Auth | Submit lost item + photos -> triggers 5-agent pipeline |
| `POST` | `/api/items/found` | Auth | Submit found item + photos -> triggers 5-agent pipeline |
| `POST` | `/api/items/check-duplicate` | Auth | Smart duplicate report detection |
| `GET` | `/api/matches`, `/api/matches/:id` | Optional | List matches & inspect explainable breakdown |
| `POST` | `/api/claims/initiate` | Auth | Start claim & generate verification questions |
| `GET/POST` | `/api/claims/:id`, `/api/claims/:id/submit` | Auth | View questions & evaluate claimant answers |
| `POST` | `/api/claims/:id/handover` | Admin/Coord | Record physical handover -> `RECOVERED` |
| `GET/PATCH` | `/api/notifications` | Auth | Notification centre & read status |
| `POST` | `/api/assistant/query` | Auth | AI Detective conversational assistant |
| `GET/POST/PUT` | `/api/locations` | Public/Admin | Campus location intelligence & map |
| `GET` | `/api/analytics` | Public | Platform KPIs, category/location stats, feed |
| `GET/POST/PUT` | `/api/admin/*` | Admin/Coord | Users, weights, claim overrides, flag reports, audit logs |
| `POST` | `/api/demo/run-investigation` | Public | Live Hackathon Presentation Mode demo |

## 5. Hackathon Demonstration Instructions

1. Open `http://localhost:5173` and scroll to **Hackathon Presentation Mode**.
2. Run **Scenario 1 (Strong Match)** to demonstrate 93%+ multi-agent alignment on boAt Headphones.
3. Run **Scenario 2 (Visually Similar Non-Match)** to show how Description Detective catches brand/capacity conflicts on black water bottles.
4. Run **Scenario 3 (Location & Time Discrepancy)** to show contextual flagging on the Navy Backpack.
5. Click **Sign In** and use the **One-Click Student** button to report a new item or complete Ownership Verification on the Student ID Card.
6. Sign in as **Admin** to demonstrate claim override with recorded reason, matching weight tuning, and handover sign-off.
