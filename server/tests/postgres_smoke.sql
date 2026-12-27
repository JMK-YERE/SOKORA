BEGIN;
DO $$
DECLARE a bigint; b bigint; ua bigint; sb bigint;
BEGIN
 INSERT INTO darasahub_schools(code,name) VALUES('TEST-A','Test A') RETURNING id INTO a;
 INSERT INTO darasahub_schools(code,name) VALUES('TEST-B','Test B') RETURNING id INTO b;
 INSERT INTO darasahub_users(school_id,email,password_hash,role) VALUES(a,'admin@example.invalid','not-a-real-hash','SCHOOL_ADMIN') RETURNING id INTO ua;
 INSERT INTO darasahub_students(school_id,admission_no,full_name) VALUES(b,'T001','Test Student') RETURNING id INTO sb;
 BEGIN
  INSERT INTO darasahub_student_accounts(school_id,student_id,user_id) VALUES(a,sb,ua);
  RAISE EXCEPTION 'cross-school student account unexpectedly accepted';
 EXCEPTION WHEN foreign_key_violation THEN NULL;
 END;
 IF (SELECT count(*) FROM darasahub_schools WHERE id IN (a,b)) <> 2 THEN RAISE EXCEPTION 'school setup failed'; END IF;
END $$;
ROLLBACK;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM darasahub_schools WHERE code IN ('TEST-A','TEST-B')) THEN RAISE EXCEPTION 'rollback failed'; END IF;
END $$;
