CREATE TABLE IF NOT EXISTS "DeployedTokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"contractAddress" varchar(42) NOT NULL,
	"tokenName" varchar(100) NOT NULL,
	"tokenSymbol" varchar(20) NOT NULL,
	"initialSupply" varchar(50) NOT NULL,
	"decimals" varchar(3) DEFAULT '18' NOT NULL,
	"network" varchar(20) DEFAULT 'hedera-testnet' NOT NULL,
	"transactionHash" varchar(66),
	"deployerAddress" varchar(42) NOT NULL,
	"userId" uuid NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"deploymentStatus" varchar DEFAULT 'pending' NOT NULL,
	"gasUsed" varchar(20),
	"gasPrice" varchar(20)
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "DeployedTokens" ADD CONSTRAINT "DeployedTokens_userId_User_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
