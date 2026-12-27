BEGIN;
CREATE TABLE darasahub_teacher_assignments(
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 school_id BIGINT NOT NULL,
 teacher_id BIGINT NOT NULL,
 class_id BIGINT NOT NULL,
 subject VARCHAR(120) NOT NULL,
 academic_year INTEGER NOT NULL CHECK(academic_year BETWEEN 2000 AND 2200),
 FOREIGN KEY(school_id,teacher_id) REFERENCES darasahub_users(school_id,id),
 FOREIGN KEY(school_id,class_id) REFERENCES darasahub_classes(school_id,id),
 UNIQUE(school_id,teacher_id,class_id,subject,academic_year)
);
ALTER TABLE darasahub_results ADD COLUMN approved_by BIGINT;
ALTER TABLE darasahub_results ADD COLUMN published_at TIMESTAMPTZ;
ALTER TABLE darasahub_results ADD FOREIGN KEY(school_id,approved_by) REFERENCES darasahub_users(school_id,id);
ALTER TABLE darasahub_results ADD CONSTRAINT darasahub_publication_metadata CHECK(NOT published OR (approved_by IS NOT NULL AND published_at IS NOT NULL));
CREATE TABLE darasahub_result_audit(
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 school_id BIGINT NOT NULL REFERENCES darasahub_schools(id),
 actor_id BIGINT NOT NULL,
 result_id BIGINT NOT NULL REFERENCES darasahub_results(id),
 event VARCHAR(30) NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 FOREIGN KEY(school_id,actor_id) REFERENCES darasahub_users(school_id,id)
);
CREATE INDEX darasahub_assignment_scope ON darasahub_teacher_assignments(school_id,teacher_id,class_id,academic_year);
COMMIT;