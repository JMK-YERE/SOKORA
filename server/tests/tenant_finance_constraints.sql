BEGIN;
DO $$
DECLARE a bigint; b bigint; sa bigint; sb bigint; invoice bigint; room bigint;
BEGIN
 INSERT INTO darasahub_schools(code,name) VALUES('TEST-FIN-A','Test Finance A') RETURNING id INTO a;
 INSERT INTO darasahub_schools(code,name) VALUES('TEST-FIN-B','Test Finance B') RETURNING id INTO b;
 INSERT INTO darasahub_students(school_id,admission_no,full_name) VALUES(a,'A1','Student A') RETURNING id INTO sa;
 INSERT INTO darasahub_students(school_id,admission_no,full_name) VALUES(b,'B1','Student B') RETURNING id INTO sb;
 INSERT INTO darasahub_invoices(school_id,student_id,description,amount,due_date) VALUES(a,sa,'Tuition',100,'2027-01-01') RETURNING id INTO invoice;
 INSERT INTO darasahub_boarding_rooms(school_id,name,capacity) VALUES(a,'Room A',10) RETURNING id INTO room;
 BEGIN
  INSERT INTO darasahub_invoices(school_id,student_id,description,amount,due_date) VALUES(a,sb,'Cross tenant',100,'2027-01-01');
  RAISE EXCEPTION 'Cross-tenant invoice accepted';
 EXCEPTION WHEN foreign_key_violation THEN NULL; END;
 BEGIN
  INSERT INTO darasahub_payments(school_id,invoice_id,amount,reference) VALUES(b,invoice,10,'TEST-PAY');
  RAISE EXCEPTION 'Cross-tenant payment accepted';
 EXCEPTION WHEN foreign_key_violation THEN NULL; END;
 BEGIN
  INSERT INTO darasahub_boarding_assignments(school_id,student_id,room_id,academic_year) VALUES(b,sb,room,2027);
  RAISE EXCEPTION 'Cross-tenant boarding accepted';
 EXCEPTION WHEN foreign_key_violation THEN NULL; END;
 BEGIN
  INSERT INTO darasahub_payments(school_id,invoice_id,amount,reference) VALUES(a,invoice,-1,'TEST-NEGATIVE');
  RAISE EXCEPTION 'Negative payment accepted';
 EXCEPTION WHEN check_violation THEN NULL; END;
END $$;
ROLLBACK;