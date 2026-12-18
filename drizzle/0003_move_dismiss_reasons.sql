-- Dismissal reasons used to be written into the user's notes; give them their own column.
UPDATE `jobs`
SET `dismiss_reason` = trim(substr(`notes`, length('Dismissed by agent: ') + 1)), `notes` = NULL
WHERE `notes` LIKE 'Dismissed by agent: %' AND instr(`notes`, char(10)) = 0;--> statement-breakpoint
-- Jobs the user has already acted on count as seen; only untouched "new" jobs start unseen.
UPDATE `jobs` SET `viewed_at` = `status_changed_at` WHERE `status` != 'new';
