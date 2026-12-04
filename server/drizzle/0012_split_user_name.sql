ALTER TABLE "users" RENAME COLUMN "name" TO "first_name";--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "city" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "state" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "country" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "last_name" text;--> statement-breakpoint
-- Split existing names at the first space ("Sam Lee" -> "Sam" + "Lee"); a one-word name gets an
-- empty last name. Both sides read the old first_name, so the order of the two SETs doesn't matter.
UPDATE "users" SET
  "first_name" = split_part("first_name", ' ', 1),
  "last_name" = CASE
    WHEN position(' ' in "first_name") > 0
      THEN trim(substr("first_name", position(' ' in "first_name") + 1))
    ELSE ''
  END;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "last_name" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "email" text;