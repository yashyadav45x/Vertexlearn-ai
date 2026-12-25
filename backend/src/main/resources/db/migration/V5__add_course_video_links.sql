ALTER TABLE courses
    ADD COLUMN video_url VARCHAR(2048) NULL;

ALTER TABLE courses
    ADD COLUMN video_duration_minutes INTEGER NULL;

ALTER TABLE courses
    ADD CONSTRAINT chk_courses_video_duration
        CHECK (video_duration_minutes IS NULL OR video_duration_minutes >= 5);
