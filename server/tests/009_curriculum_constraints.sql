-- Run only against a disposable database after migrations 001-009.
-- psql -v ON_ERROR_STOP=1 -f server/tests/009_curriculum_constraints.sql
BEGIN;
INSERT INTO darasahub_education_levels(code,label) VALUES ('TEST_LEVEL','Test level');
INSERT INTO darasahub_curriculum_versions(education_level_id,code,label,effective_from)
SELECT id,'TEST_CURRICULUM','Test curriculum',2027 FROM darasahub_education_levels WHERE code='TEST_LEVEL';
INSERT INTO darasahub_subject_catalog(code,label) VALUES ('TEST_SUBJECT','Test subject');
INSERT INTO darasahub_curriculum_catalog_subjects(curriculum_id,subject_id,requirement_type,condition_text)
SELECT c.id,s.id,'CONDITIONAL','Test condition' FROM darasahub_curriculum_versions c CROSS JOIN darasahub_subject_catalog s WHERE c.code='TEST_CURRICULUM' AND s.code='TEST_SUBJECT';
INSERT INTO darasahub_subject_catalog(code,label) VALUES ('TEST_SUBJECT_2','Second test subject');
DO $$
BEGIN
 BEGIN
  INSERT INTO darasahub_subject_catalog(code,label) VALUES ('TEST_SUBJECT','Duplicate');
  RAISE EXCEPTION 'duplicate subject was accepted';
 EXCEPTION WHEN unique_violation THEN NULL;
 END;
 BEGIN
  INSERT INTO darasahub_curriculum_catalog_subjects(curriculum_id,subject_id,requirement_type)
  SELECT c.id,s.id,'CONDITIONAL' FROM darasahub_curriculum_versions c CROSS JOIN darasahub_subject_catalog s WHERE c.code='TEST_CURRICULUM' AND s.code='TEST_SUBJECT_2';
  RAISE EXCEPTION 'invalid registration was accepted';
 EXCEPTION WHEN check_violation THEN NULL;
 END;
END $$;
ROLLBACK;
