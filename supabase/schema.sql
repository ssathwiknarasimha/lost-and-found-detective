-- =============================================================================
-- THE LOST & FOUND DETECTIVE - Supabase PostgreSQL Schema
-- All 15 required tables, Primary Keys, Foreign Keys, Indexes, RLS & Storage
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. users (mirrors / extends auth.users for standalone or Supabase Auth)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin', 'coordinator')),
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. profiles
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  student_id_code TEXT,
  department TEXT,
  phone TEXT,
  avatar_url TEXT,
  contact_preference TEXT NOT NULL DEFAULT 'in_app' CHECK (contact_preference IN ('in_app', 'email', 'both')),
  notification_email_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. campus_locations (created before items for FK reference)
CREATE TABLE IF NOT EXISTS campus_locations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL,
  building_code TEXT NOT NULL,
  zone TEXT NOT NULL,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  map_x DOUBLE PRECISION NOT NULL DEFAULT 50,
  map_y DOUBLE PRECISION NOT NULL DEFAULT 50,
  nearby_locations JSONB NOT NULL DEFAULT '[]'::jsonb,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. lost_items
CREATE TABLE IF NOT EXISTS lost_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  brand TEXT,
  colour TEXT,
  model_or_features TEXT,
  date_lost DATE NOT NULL,
  time_lost TEXT,
  location_id UUID REFERENCES campus_locations(id),
  location_name TEXT NOT NULL,
  additional_details TEXT,
  confidential_details TEXT,
  contact_preference TEXT NOT NULL DEFAULT 'in_app',
  is_sensitive BOOLEAN NOT NULL DEFAULT FALSE,
  is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'LOST' CHECK (status IN (
    'LOST', 'MATCH IDENTIFIED', 'CLAIM PENDING', 'VERIFICATION IN PROGRESS',
    'ADMIN REVIEW', 'CLAIM APPROVED', 'CLAIM REJECTED', 'RECOVERED'
  )),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. found_items
CREATE TABLE IF NOT EXISTS found_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  brand TEXT,
  colour TEXT,
  distinctive_features TEXT,
  confidential_details TEXT,
  date_found DATE NOT NULL,
  time_found TEXT,
  location_id UUID REFERENCES campus_locations(id),
  location_name TEXT NOT NULL,
  additional_info TEXT,
  is_sensitive BOOLEAN NOT NULL DEFAULT FALSE,
  is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'FOUND' CHECK (status IN (
    'FOUND', 'MATCH IDENTIFIED', 'CLAIM PENDING', 'VERIFICATION IN PROGRESS',
    'ADMIN REVIEW', 'CLAIM APPROVED', 'CLAIM REJECTED', 'RECOVERED'
  )),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. item_images
CREATE TABLE IF NOT EXISTS item_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  item_type TEXT NOT NULL CHECK (item_type IN ('lost', 'found')),
  lost_item_id UUID REFERENCES lost_items(id) ON DELETE CASCADE,
  found_item_id UUID REFERENCES found_items(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  storage_path TEXT,
  mime_type TEXT,
  file_size INTEGER,
  is_primary BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. image_analysis
CREATE TABLE IF NOT EXISTS image_analysis (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  image_id UUID NOT NULL REFERENCES item_images(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('lost', 'found')),
  item_id UUID NOT NULL,
  primary_object TEXT NOT NULL,
  predicted_category TEXT NOT NULL,
  detected_colours JSONB NOT NULL DEFAULT '[]'::jsonb,
  detected_brand TEXT,
  visual_features JSONB NOT NULL DEFAULT '[]'::jsonb,
  structured_description TEXT NOT NULL,
  embedding_vector JSONB,
  analysis_mode TEXT NOT NULL DEFAULT 'local-heuristic',
  confidence DOUBLE PRECISION NOT NULL DEFAULT 0.0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. ai_matches
CREATE TABLE IF NOT EXISTS ai_matches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lost_item_id UUID NOT NULL REFERENCES lost_items(id) ON DELETE CASCADE,
  found_item_id UUID NOT NULL REFERENCES found_items(id) ON DELETE CASCADE,
  overall_score DOUBLE PRECISION NOT NULL,
  image_score DOUBLE PRECISION NOT NULL,
  description_score DOUBLE PRECISION NOT NULL,
  attribute_score DOUBLE PRECISION NOT NULL,
  location_score DOUBLE PRECISION NOT NULL,
  time_score DOUBLE PRECISION NOT NULL,
  match_category TEXT NOT NULL CHECK (match_category IN (
    'Strong potential match', 'Possible match', 'Weak potential match', 'Low relevance'
  )),
  explanation TEXT NOT NULL,
  matching_attributes JSONB NOT NULL DEFAULT '[]'::jsonb,
  conflicting_attributes JSONB NOT NULL DEFAULT '[]'::jsonb,
  ai_mode TEXT NOT NULL DEFAULT 'local-heuristic',
  status TEXT NOT NULL DEFAULT 'MATCH IDENTIFIED',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (lost_item_id, found_item_id)
);

-- 8. agent_activity
CREATE TABLE IF NOT EXISTS agent_activity (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  investigation_id UUID NOT NULL,
  match_id UUID REFERENCES ai_matches(id) ON DELETE SET NULL,
  agent_name TEXT NOT NULL CHECK (agent_name IN (
    'Image Detective',
    'Description Detective',
    'Location & Time Investigator',
    'Ownership Verification Agent',
    'Notification & Recovery Agent'
  )),
  current_task TEXT NOT NULL,
  processing_status TEXT NOT NULL CHECK (processing_status IN ('queued', 'running', 'completed', 'failed')),
  findings TEXT NOT NULL,
  execution_mode TEXT NOT NULL DEFAULT 'local-heuristic',
  duration_ms INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. claims (referenced by verification_questions & verification_answers)
CREATE TABLE IF NOT EXISTS claims (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id UUID NOT NULL REFERENCES ai_matches(id) ON DELETE CASCADE,
  lost_item_id UUID NOT NULL REFERENCES lost_items(id) ON DELETE CASCADE,
  found_item_id UUID NOT NULL REFERENCES found_items(id) ON DELETE CASCADE,
  claimant_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'CLAIM PENDING' CHECK (status IN (
    'CLAIM PENDING', 'VERIFICATION IN PROGRESS', 'ADMIN REVIEW',
    'CLAIM APPROVED', 'CLAIM REJECTED', 'RECOVERED'
  )),
  verification_confidence DOUBLE PRECISION,
  ai_recommendation TEXT CHECK (ai_recommendation IN ('APPROVE', 'REJECT', 'ADMIN_REVIEW')),
  ai_explanation TEXT,
  admin_decision_by UUID REFERENCES users(id),
  admin_override_reason TEXT,
  recovery_instructions TEXT,
  handover_recorded_by UUID REFERENCES users(id),
  handover_at TIMESTAMPTZ,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. verification_questions
CREATE TABLE IF NOT EXISTS verification_questions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  claim_id UUID NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL DEFAULT 'open_text',
  expected_hint TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. verification_answers
CREATE TABLE IF NOT EXISTS verification_answers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  claim_id UUID NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES verification_questions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  answer_text TEXT NOT NULL,
  similarity_score DOUBLE PRECISION,
  evaluation_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. notifications
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  notification_type TEXT NOT NULL,
  link_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  email_sent BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. item_status_history
CREATE TABLE IF NOT EXISTS item_status_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('lost_item', 'found_item', 'claim', 'match')),
  entity_id UUID NOT NULL,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES users(id),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. admin_actions
CREATE TABLE IF NOT EXISTS admin_actions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id UUID NOT NULL,
  reason TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- INDEXES
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_lost_items_user ON lost_items(user_id);
CREATE INDEX IF NOT EXISTS idx_lost_items_status ON lost_items(status);
CREATE INDEX IF NOT EXISTS idx_lost_items_category ON lost_items(category);
CREATE INDEX IF NOT EXISTS idx_found_items_user ON found_items(user_id);
CREATE INDEX IF NOT EXISTS idx_found_items_status ON found_items(status);
CREATE INDEX IF NOT EXISTS idx_found_items_category ON found_items(category);
CREATE INDEX IF NOT EXISTS idx_ai_matches_score ON ai_matches(overall_score DESC);
CREATE INDEX IF NOT EXISTS idx_claims_claimant ON claims(claimant_user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_agent_activity_investigation ON agent_activity(investigation_id);
CREATE INDEX IF NOT EXISTS idx_status_history_entity ON item_status_history(entity_type, entity_id);

-- =============================================================================
-- ROW-LEVEL SECURITY (RLS) POLICIES FOR SUPABASE
-- =============================================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE lost_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE found_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Students view own lost items or admins view all" ON lost_items
  FOR SELECT USING (
    auth.uid() = user_id OR
    EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'coordinator'))
  );

CREATE POLICY "Users view own verification answers only" ON verification_answers
  FOR SELECT USING (
    auth.uid() = user_id OR
    EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'coordinator'))
  );

CREATE POLICY "Users view own notifications" ON notifications
  FOR SELECT USING (auth.uid() = user_id);

-- Supabase Storage Bucket Policy (item-images)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('item-images', 'item-images', false);
-- CREATE POLICY "Authenticated users can upload item images" ON storage.objects
--   FOR INSERT WITH CHECK (bucket_id = 'item-images' AND auth.role() = 'authenticated');
