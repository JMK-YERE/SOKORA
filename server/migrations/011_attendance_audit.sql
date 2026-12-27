BEGIN;
CREATE TABLE darasahub_attendance_audit (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 school_id BIGINT NOT NULL,
 attendance_id BIGINT NOT NULL,
 old_status VARCHAR(12) NOT NULL,
 new_status VARCHAR(12) NOT NULL,
 old_note VARCHAR(300),
 new_note VARCHAR(300),
 changed_by BIGINT NOT NULL,
 changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 FOREIGN KEY(school_id,changed_by) REFERENCES darasahub_users(school_id,id)
);
CREATE FUNCTION darasahub_log_attendance_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.status IS DISTINCT FROM NEW.status OR OLD.note IS DISTINCT FROM NEW.note THEN
  INSERT INTO darasahub_attendance_audit(school_id,attendance_id,old_status,new_status,old_note,new_note,changed_by)
  VALUES(NEW.school_id,NEW.id,OLD.status,NEW.status,OLD.note,NEW.note,NEW.recorded_by);
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER darasahub_attendance_change AFTER UPDATE ON darasahub_attendance
FOR EACH ROW EXECUTE FUNCTION darasahub_log_attendance_change();
COMMIT;
