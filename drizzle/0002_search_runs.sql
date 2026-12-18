CREATE TABLE `search_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`queries` text NOT NULL,
	`sources` text NOT NULL,
	`new_count` integer NOT NULL,
	`known_count` integer NOT NULL,
	`stopped_sources` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch('subsec') * 1000) NOT NULL
);
--> statement-breakpoint
ALTER TABLE `jobs` ADD `dismiss_reason` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `run_id` text REFERENCES search_runs(id);--> statement-breakpoint
ALTER TABLE `jobs` ADD `viewed_at` integer;--> statement-breakpoint
CREATE INDEX `jobs_run_idx` ON `jobs` (`run_id`);