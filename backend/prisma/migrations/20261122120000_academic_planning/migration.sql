ALTER TABLE "profiles" ADD COLUMN "institution" VARCHAR(120),
  ADD COLUMN "program" VARCHAR(120), ADD COLUMN "semester" INTEGER,
  ADD COLUMN "attendanceTarget" INTEGER,
  ADD CONSTRAINT "profiles_academic_ranges" CHECK (
    ("semester" IS NULL OR "semester" BETWEEN 1 AND 20) AND
    ("attendanceTarget" IS NULL OR "attendanceTarget" BETWEEN 1 AND 100)
  );

CREATE TABLE "timetable_entries" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "subject" VARCHAR(80) NOT NULL,
  "location" VARCHAR(120) NOT NULL DEFAULT '',
  "weekday" INTEGER NOT NULL,
  "startMinute" INTEGER NOT NULL,
  "endMinute" INTEGER NOT NULL,
  CONSTRAINT "timetable_entry_ranges" CHECK (
    "weekday" BETWEEN 1 AND 7 AND "startMinute" >= 0 AND
    "endMinute" <= 1440 AND "startMinute" < "endMinute"
  )
);
CREATE INDEX "timetable_entries_userId_weekday_startMinute_idx"
  ON "timetable_entries"("userId", "weekday", "startMinute");
