CREATE TYPE "public"."advice_source" AS ENUM('llm', 'rules');--> statement-breakpoint
CREATE TABLE "daily_advice" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"date" date NOT NULL,
	"signals_hash" text NOT NULL,
	"source" "advice_source" NOT NULL,
	"headline" text NOT NULL,
	"summary" text NOT NULL,
	"suggested_session" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "daily_advice_user_date_unique" UNIQUE("user_id","date")
);
