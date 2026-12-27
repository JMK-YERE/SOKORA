BEGIN;
CREATE TABLE darasahub_student_accounts (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 school_id BIGINT NOT NULL,
 student_id BIGINT NOT NULL,
 user_id BIGINT,
 active BOOLEAN NOT NULL DEFAULT true,
 pin_changed_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE(school_id,student_id),
 UNIQUE(school_id,user_id),
 FOREIGN KEY(school_id,student_id) REFERENCES darasahub_students(school_id,id),
 FOREIGN KEY(school_id,user_id) REFERENCES darasahub_users(school_id,id)
);
ALTER TABLE darasahub_student_accounts ADD COLUMN pin_hash TEXT;
ALTER TABLE darasahub_student_accounts ADD COLUMN failed_attempts INTEGER NOT NULL DEFAULT 0 CHECK(failed_attempts>=0);
ALTER TABLE darasahub_student_accounts ADD COLUMN locked_until TIMESTAMPTZ;
CREATE TABLE darasahub_student_access_audit (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 school_id BIGINT NOT NULL REFERENCES darasahub_schools(id),
 student_id BIGINT,
 event VARCHAR(40) NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 FOREIGN KEY(school_id,student_id) REFERENCES darasahub_students(school_id,id)
);
CREATE INDEX darasahub_student_audit_scope ON darasahub_student_access_audit(school_id,student_id,created_at);
COMMIT;