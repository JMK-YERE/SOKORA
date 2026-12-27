BEGIN;
ALTER TABLE darasahub_users ADD COLUMN IF NOT EXISTS auth_version INTEGER NOT NULL DEFAULT 1 CHECK(auth_version > 0);
CREATE INDEX IF NOT EXISTS darasahub_active_user_scope ON darasahub_users(school_id,id,auth_version) WHERE active;
COMMIT;
