ALTER TABLE "DeployedTokens" ADD COLUMN "balanceLastChecked" timestamp;--> statement-breakpoint
ALTER TABLE "DeployedTokens" ADD COLUMN "lastKnownBalance" varchar(50);