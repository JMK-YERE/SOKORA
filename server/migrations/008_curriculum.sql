BEGIN;
CREATE TABLE darasahub_curriculum_subjects (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 school_id BIGINT NOT NULL,
 class_id BIGINT NOT NULL,
 academic_year INTEGER NOT NULL CHECK(academic_year BETWEEN 2000 AND 2200),
 subject VARCHAR(120) NOT NULL CHECK(length(trim(subject))>0),
 compulsory BOOLEAN NOT NULL DEFAULT true,
 UNIQUE(school_id,class_id,academic_year,subject),
 UNIQUE(school_id,id),
 FOREIGN KEY(school_id,class_id) REFERENCES darasahub_classes(school_id,id)
);
CREATE TABLE darasahub_student_subjects (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 school_id BIGINT NOT NULL,
 student_id BIGINT NOT NULL,
 curriculum_subject_id BIGINT NOT NULL,
 status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE','EXEMPT')),
 exemption_reason TEXT,
 CHECK((status='EXEMPT' AND length(trim(exemption_reason))>0) OR (status='ACTIVE' AND exemption_reason IS NULL)),
 UNIQUE(school_id,student_id,curriculum_subject_id),
 FOREIGN KEY(school_id,student_id) REFERENCES darasahub_students(school_id,id),
 FOREIGN KEY(school_id,curriculum_subject_id) REFERENCES darasahub_curriculum_subjects(school_id,id)
);
CREATE INDEX darasahub_curriculum_scope ON darasahub_curriculum_subjects(school_id,class_id,academic_year);
CREATE INDEX darasahub_subject_registration_scope ON darasahub_student_subjects(school_id,student_id,status);
COMMIT;
