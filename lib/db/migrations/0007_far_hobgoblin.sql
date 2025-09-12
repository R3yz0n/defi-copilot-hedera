ALTER TABLE "User" ALTER COLUMN "email" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "User" ADD COLUMN "walletAddress" varchar(42);--> statement-breakpoint
ALTER TABLE "User" ADD COLUMN "authType" varchar DEFAULT 'email' NOT NULL;