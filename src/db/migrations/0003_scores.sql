CREATE TABLE "attempt_scores" (
	"attempt_id" uuid PRIMARY KEY NOT NULL,
	"total" integer NOT NULL,
	"max_total" integer DEFAULT 100 NOT NULL,
	"rubric_version" text NOT NULL,
	"checks" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "attempt_scores_total_range" CHECK ("attempt_scores"."total" between 0 and 100)
);
--> statement-breakpoint
ALTER TABLE "attempt_scores" ADD CONSTRAINT "attempt_scores_attempt_id_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."attempts"("id") ON DELETE cascade ON UPDATE no action;