#!/bin/sh
set -eu

if [ "$#" -ne 1 ]; then
  echo "Usage: $0 <booted-simulator-udid>" >&2
  exit 64
fi

simulator_udid=$1
bundle_id=com.milleniumgroup.repbreak
state=$(xcrun simctl list devices | grep "$simulator_udid" || true)

case "$state" in
  *"(Booted)"*) ;;
  *)
    echo "Refusing to seed: $simulator_udid is not a booted simulator." >&2
    exit 65
    ;;
esac

data_container=$(xcrun simctl get_app_container "$simulator_udid" "$bundle_id" data)
database_path="$data_container/Library/LocalDatabase/repbreak.db"

if [ ! -f "$database_path" ]; then
  echo "RepBreak database not found at $database_path. Launch the app once first." >&2
  exit 66
fi

backup_path="${database_path}.pre-marketing-demo"
cp -p "$database_path" "$backup_path"

sqlite3 "$database_path" <<'SQL'
PRAGMA foreign_keys = ON;
BEGIN IMMEDIATE;

DELETE FROM recovery_checkins;
DELETE FROM exercise_mastery;
DELETE FROM session_logs;
DELETE FROM daily_workout_plan_exercises;
DELETE FROM daily_workout_plans;
DELETE FROM reminder_plans;
DELETE FROM app_settings;
DROP TRIGGER IF EXISTS marketing_demo_plan_link;

INSERT INTO app_settings (key, value) VALUES
  ('dailyGoal', '3'),
  ('walkthrough.completed.v1', '1'),
  ('onboardingAssessment', '{"goal":"desk_mobility","level":"intermediate","timeAvailability":5,"equipment":["none"],"limitations":[],"workoutDays":[1,2,3,4,5],"reminderTime":"09:30","completedAt":"2026-10-20T13:00:00.000Z"}'),
  ('weeklyMuscleFocus.v1.' || date('now', 'localtime', 'weekday 1', '-7 days'), '["mobility","core","glutes"]');

INSERT INTO reminder_plans (
  id, label, interval_minutes, start_time, end_time, days_json, mode,
  exercise_id, exercise_ids_json, enabled, created_at, updated_at
) VALUES
  ('demo_reminder_focus', 'Workday movement', 60, '09:00', '17:00',
   '[1,2,3,4,5]', 'ordered', NULL,
   '["exercise_bodyweight_bodyweight_squat","exercise_bodyweight_push_up","exercise_bodyweight_bird_dog"]',
   1, datetime('now'), datetime('now')),
  ('demo_reminder_reset', 'Afternoon reset', 90, '13:00', '18:00',
   '[1,2,3,4,5]', 'random', NULL,
   '["exercise_bodyweight_glute_bridge","exercise_bodyweight_dead_bug","exercise_bodyweight_plank"]',
   1, datetime('now'), datetime('now'));

INSERT INTO daily_workout_plans (
  id, date_key, label, start_time, end_time, reminder_interval_minutes,
  recurrence, notification_sound, enabled, created_at, updated_at
) VALUES (
  'demo_plan_today', date('now', 'localtime'), 'Desk-day reset', '09:30', '17:30',
  75, 'once', 'default', 1, datetime('now'), datetime('now')
);

INSERT INTO daily_workout_plan_exercises (
  plan_id, exercise_id, duration_seconds, sets, exercise_order
) VALUES
  ('demo_plan_today', 'exercise_bodyweight_bodyweight_squat', 120, 2, 0),
  ('demo_plan_today', 'exercise_bodyweight_bird_dog', 180, 1, 1),
  ('demo_plan_today', 'exercise_bodyweight_glute_bridge', 120, 2, 2);

-- The app refreshes its bundled exercise rows with INSERT OR REPLACE on launch.
-- SQLite implements that as delete+insert, so the foreign-key cascade removes
-- plan links. This simulator-only trigger restores each demo link immediately
-- after its corresponding bundled exercise is reinserted.
CREATE TRIGGER marketing_demo_plan_link
AFTER INSERT ON exercises
WHEN NEW.id IN (
  'exercise_bodyweight_bodyweight_squat',
  'exercise_bodyweight_bird_dog',
  'exercise_bodyweight_glute_bridge'
)
BEGIN
  INSERT OR REPLACE INTO daily_workout_plan_exercises (
    plan_id, exercise_id, duration_seconds, sets, exercise_order
  ) VALUES (
    'demo_plan_today',
    NEW.id,
    CASE NEW.id
      WHEN 'exercise_bodyweight_bird_dog' THEN 180
      ELSE 120
    END,
    CASE NEW.id
      WHEN 'exercise_bodyweight_bird_dog' THEN 1
      ELSE 2
    END,
    CASE NEW.id
      WHEN 'exercise_bodyweight_bodyweight_squat' THEN 0
      WHEN 'exercise_bodyweight_bird_dog' THEN 1
      ELSE 2
    END
  );
END;

INSERT INTO session_logs (
  id, exercise_id, exercise_name, planned_seconds, actual_seconds, xp, score,
  status, started_at, completed_at, log_date
)
WITH RECURSIVE days(offset) AS (
  VALUES(0) UNION ALL SELECT offset + 1 FROM days WHERE offset < 11
)
SELECT
  'demo_session_' || offset,
  CASE offset % 4
    WHEN 0 THEN 'exercise_bodyweight_bodyweight_squat'
    WHEN 1 THEN 'exercise_bodyweight_bird_dog'
    WHEN 2 THEN 'exercise_bodyweight_glute_bridge'
    ELSE 'exercise_bodyweight_push_up'
  END,
  CASE offset % 4
    WHEN 0 THEN 'Bodyweight Squat'
    WHEN 1 THEN 'Bird Dog'
    WHEN 2 THEN 'Glute Bridge'
    ELSE 'Push-Up'
  END,
  120,
  90 + (offset % 3) * 30,
  18 + (offset % 4) * 4,
  20 + (offset % 3) * 10,
  'completed',
  datetime('now', 'localtime', '-' || offset || ' days', '-3 minutes'),
  datetime('now', 'localtime', '-' || offset || ' days'),
  date('now', 'localtime', '-' || offset || ' days')
FROM days;

INSERT INTO session_logs VALUES
  ('demo_session_today_bonus', 'exercise_bodyweight_dead_bug', 'Dead Bug',
   120, 120, 28, 20, 'completed', datetime('now', '-8 minutes'),
   datetime('now', '-6 minutes'), date('now', 'localtime'));

INSERT INTO recovery_checkins (
  id, session_id, exercise_id, pain_level, energy_level, notes, created_at, quantity
) VALUES
  ('demo_recovery_today', 'demo_session_today_bonus',
   'exercise_bodyweight_dead_bug', 'none', 'better',
   'Felt looser after moving.', datetime('now', '-5 minutes'), 12);

INSERT INTO exercise_mastery (
  exercise_id, completed_count, clean_streak, best_seconds,
  progression_ready, last_completed_at
) VALUES
  ('exercise_bodyweight_bodyweight_squat', 8, 5, 180, 1, datetime('now')),
  ('exercise_bodyweight_bird_dog', 6, 4, 150, 1, datetime('now', '-1 day')),
  ('exercise_bodyweight_glute_bridge', 5, 3, 140, 1, datetime('now', '-2 days')),
  ('exercise_bodyweight_push_up', 4, 2, 120, 0, datetime('now', '-3 days'));

COMMIT;
SQL

echo "Seeded isolated simulator database: $database_path"
echo "Backup: $backup_path"
