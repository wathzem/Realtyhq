CREATE TABLE "property_analyses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"address" text NOT NULL,
	"inputs" jsonb NOT NULL,
	"arv" integer,
	"max_offer" integer,
	"flip_profit" integer,
	"cash_flow" integer,
	"grade" text DEFAULT 'incomplete' NOT NULL,
	"ai_review" jsonb,
	"data_sources" text[] DEFAULT '{}'::text[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "property_analyses" ADD CONSTRAINT "property_analyses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "property_analyses_user_idx" ON "property_analyses" USING btree ("user_id","updated_at");