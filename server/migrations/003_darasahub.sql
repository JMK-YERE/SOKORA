BEGIN;
CREATE TABLE darasahub_schools (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 code VARCHAR(40) UNIQUE NOT NULL CHECK (code ~ '^[A-Z0-9-]+$'),
 name VARCHAR(200) NOT NULL,
 active BOOLEAN NOT NULL DEFAULT true
);
CREATE TABLE darasahub_users (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 school_id BIGINT NOT NULL REFERENCES darasahub_schools(id),
 email VARCHAR(254) NOT NULL,
 password_hash TEXT NOT NULL,
 role VARCHAR(30) NOT NULL CHECK (role IN ('SCHOOL_ADMIN','HEADTEACHER','TEACHER','STUDENT','PARENT')),
 active BOOLEAN NOT NULL DEFAULT true,
 UNIQUE(school_id,id)
);
CREATE UNIQUE INDEX darasahub_user_email ON darasahub_users(school_id,lower(email));
CREATE TABLE darasahub_students (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 school_id BIGINT NOT NULL REFERENCES darasahub_schools(id),
 admission_no VARCHAR(50) NOT NULL,
 full_name VARCHAR(200) NOT NULL,
 UNIQUE(school_id,admission_no),
 UNIQUE(school_id,id)
);
CREATE INDEX darasahub_students_school ON darasahub_students(school_id,id);
COMMIT;
