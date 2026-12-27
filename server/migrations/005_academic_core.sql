BEGIN;
CREATE TABLE darasahub_classes (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 school_id BIGINT NOT NULL REFERENCES darasahub_schools(id),
 name VARCHAR(100) NOT NULL,
 UNIQUE(school_id,name),UNIQUE(school_id,id)
);
CREATE TABLE darasahub_enrollments (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 school_id BIGINT NOT NULL,
 student_id BIGINT NOT NULL,
 class_id BIGINT NOT NULL,
 academic_year INTEGER NOT NULL CHECK(academic_year BETWEEN 2000 AND 2200),
 FOREIGN KEY(school_id,student_id) REFERENCES darasahub_students(school_id,id),
 FOREIGN KEY(school_id,class_id) REFERENCES darasahub_classes(school_id,id),
 UNIQUE(school_id,student_id,academic_year)
);
CREATE TABLE darasahub_results (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 school_id BIGINT NOT NULL,
 student_id BIGINT NOT NULL,
 class_id BIGINT NOT NULL,
 academic_year INTEGER NOT NULL CHECK(academic_year BETWEEN 2000 AND 2200),
 term VARCHAR(30) NOT NULL,
 subject VARCHAR(120) NOT NULL,
 score NUMERIC(5,2) NOT NULL CHECK(score BETWEEN 0 AND 100),
 published BOOLEAN NOT NULL DEFAULT false,
 FOREIGN KEY(school_id,student_id) REFERENCES darasahub_students(school_id,id),
 FOREIGN KEY(school_id,class_id) REFERENCES darasahub_classes(school_id,id),
 UNIQUE(school_id,student_id,class_id,academic_year,term,subject)
);
CREATE INDEX darasahub_results_student ON darasahub_results(school_id,student_id,academic_year) WHERE published;
COMMIT;