BEGIN;

-- No official curriculum or subject rows are seeded without source verification.
CREATE TABLE darasahub_education_levels (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 code VARCHAR(40) NOT NULL UNIQUE CHECK(code ~ '^[A-Z][A-Z0-9_]*$'),
 label VARCHAR(120) NOT NULL
);
CREATE TABLE darasahub_curriculum_versions (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 education_level_id BIGINT NOT NULL REFERENCES darasahub_education_levels(id),
 code VARCHAR(80) NOT NULL UNIQUE,
 label VARCHAR(160) NOT NULL,
 source_url TEXT,
 effective_from INTEGER NOT NULL CHECK(effective_from BETWEEN 1900 AND 2200),
 effective_to INTEGER CHECK(effective_to >= effective_from),
 status VARCHAR(16) NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','VERIFIED','RETIRED')),
 UNIQUE(education_level_id,id)
);
CREATE TABLE darasahub_subject_catalog (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 code VARCHAR(80) NOT NULL UNIQUE CHECK(code ~ '^[A-Z][A-Z0-9_]*$'),
 label VARCHAR(160) NOT NULL,
 description TEXT
);
CREATE TABLE darasahub_curriculum_catalog_subjects (
 curriculum_id BIGINT NOT NULL REFERENCES darasahub_curriculum_versions(id),
 subject_id BIGINT NOT NULL REFERENCES darasahub_subject_catalog(id),
 requirement_type VARCHAR(16) NOT NULL CHECK(requirement_type IN ('COMPULSORY','ELECTIVE','CONDITIONAL')),
 condition_text TEXT,
 PRIMARY KEY(curriculum_id,subject_id),
 CHECK(requirement_type <> 'CONDITIONAL' OR NULLIF(trim(condition_text),'') IS NOT NULL)
);
CREATE TABLE darasahub_exam_subject_mappings (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 curriculum_id BIGINT NOT NULL,
 subject_id BIGINT NOT NULL,
 authority VARCHAR(80) NOT NULL,
 exam_code VARCHAR(80) NOT NULL,
 exam_label VARCHAR(160) NOT NULL,
 source_url TEXT,
 status VARCHAR(16) NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','VERIFIED','REJECTED')),
 FOREIGN KEY(curriculum_id,subject_id) REFERENCES darasahub_curriculum_catalog_subjects(curriculum_id,subject_id),
 UNIQUE(curriculum_id,authority,exam_code)
);
-- School activation is separate from the national catalog and tenant-scoped.
CREATE TABLE darasahub_school_curricula (
 school_id BIGINT NOT NULL REFERENCES darasahub_schools(id),
 curriculum_id BIGINT NOT NULL REFERENCES darasahub_curriculum_versions(id),
 academic_year INTEGER NOT NULL CHECK(academic_year BETWEEN 1900 AND 2200),
 PRIMARY KEY(school_id,curriculum_id,academic_year)
);
CREATE INDEX darasahub_curriculum_versions_level ON darasahub_curriculum_versions(education_level_id,effective_from);
CREATE INDEX darasahub_exam_mapping_subject ON darasahub_exam_subject_mappings(curriculum_id,subject_id);
COMMIT;
