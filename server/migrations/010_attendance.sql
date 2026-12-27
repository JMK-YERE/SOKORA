BEGIN;
ALTER TABLE darasahub_enrollments ADD CONSTRAINT darasahub_enrollments_school_id_unique UNIQUE(school_id,id);
CREATE TABLE darasahub_attendance (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 school_id BIGINT NOT NULL,
 enrollment_id BIGINT NOT NULL,
 attendance_date DATE NOT NULL,
 status VARCHAR(12) NOT NULL CHECK(status IN ('PRESENT','ABSENT','LATE','EXCUSED')),
 note VARCHAR(300),
 recorded_by BIGINT NOT NULL,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 FOREIGN KEY(school_id,enrollment_id) REFERENCES darasahub_enrollments(school_id,id),
 FOREIGN KEY(school_id,recorded_by) REFERENCES darasahub_users(school_id,id),
 UNIQUE(school_id,enrollment_id,attendance_date)
);
CREATE INDEX darasahub_attendance_date ON darasahub_attendance(school_id,attendance_date);
COMMIT;
