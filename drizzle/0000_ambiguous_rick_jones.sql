CREATE TABLE `events` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`event_date` text NOT NULL,
	`details` text NOT NULL,
	`setlist_json` text DEFAULT '[]' NOT NULL,
	`vocalists_json` text DEFAULT '{}' NOT NULL,
	`team_message` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `song_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`song_id` text NOT NULL,
	`display_key` text NOT NULL,
	`capo` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `songs` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`song_key` text NOT NULL,
	`lyrics` text NOT NULL,
	`parts` text DEFAULT '' NOT NULL,
	`audio_name` text,
	`audio_key` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `team_members` (
	`user_id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`role` text DEFAULT 'member' NOT NULL,
	`created_at` integer NOT NULL
);
