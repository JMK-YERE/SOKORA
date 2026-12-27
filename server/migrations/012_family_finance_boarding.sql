BEGIN;
CREATE TABLE darasahub_parent_links(
 school_id bigint NOT NULL, parent_id bigint NOT NULL, student_id bigint NOT NULL,
 PRIMARY KEY(school_id,parent_id,student_id),
 FOREIGN KEY(school_id,parent_id) REFERENCES darasahub_users(school_id,id),
 FOREIGN KEY(school_id,student_id) REFERENCES darasahub_students(school_id,id));
CREATE TABLE darasahub_invoices(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,school_id bigint NOT NULL,student_id bigint NOT NULL,
 description varchar(200) NOT NULL,amount numeric(14,2) NOT NULL CHECK(amount>0),
 due_date date NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(school_id,id),FOREIGN KEY(school_id,student_id) REFERENCES darasahub_students(school_id,id));
CREATE TABLE darasahub_payments(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,school_id bigint NOT NULL,invoice_id bigint NOT NULL,
 amount numeric(14,2) NOT NULL CHECK(amount>0),reference varchar(120) NOT NULL,
 received_at timestamptz NOT NULL DEFAULT now(),UNIQUE(school_id,reference),
 FOREIGN KEY(school_id,invoice_id) REFERENCES darasahub_invoices(school_id,id));
CREATE TABLE darasahub_boarding_rooms(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,school_id bigint NOT NULL REFERENCES darasahub_schools(id),
 name varchar(100) NOT NULL,capacity integer NOT NULL CHECK(capacity>0),
 UNIQUE(school_id,id),UNIQUE(school_id,name));
CREATE TABLE darasahub_boarding_assignments(
 school_id bigint NOT NULL,student_id bigint NOT NULL,room_id bigint NOT NULL,
 academic_year integer NOT NULL CHECK(academic_year BETWEEN 2000 AND 2200),
 PRIMARY KEY(school_id,student_id,academic_year),
 FOREIGN KEY(school_id,student_id) REFERENCES darasahub_students(school_id,id),
 FOREIGN KEY(school_id,room_id) REFERENCES darasahub_boarding_rooms(school_id,id));
CREATE TABLE darasahub_sms_outbox(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,school_id bigint NOT NULL REFERENCES darasahub_schools(id),
 recipient varchar(20) NOT NULL CHECK(recipient ~ '^\+[1-9][0-9]{7,14}$'),
 message varchar(480) NOT NULL,status varchar(16) NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','SENT','FAILED','CANCELLED')),
 created_at timestamptz NOT NULL DEFAULT now(),sent_at timestamptz);
CREATE INDEX darasahub_sms_pending ON darasahub_sms_outbox(id) WHERE status='PENDING';
COMMIT;