CREATE TABLE "projects" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"name" varchar(255) NOT NULL,
	"connection_type" varchar(255) NOT NULL,
	"input_data" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
