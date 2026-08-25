CREATE INDEX `idx_events_date` ON `events` (`event_date`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_song_settings_user_song` ON `song_settings` (`user_id`,`song_id`);