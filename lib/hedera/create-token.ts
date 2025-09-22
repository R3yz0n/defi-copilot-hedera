import {
  Client,
  PrivateKey,
  TokenCreateTransaction,
  TokenSupplyType,
  AccountId,
  AccountInfoQuery,
} from "@hashgraph/sdk";

export interface HederaTokenResult {
  tokenId: string;
  tokenName: string;
  tokenSymbol: string;
  decimals: number;
  initialSupply: number;
  maxSupply: number;
  adminKey: string;
  supplyKey: string;
  treasuryAccountId: string;
}

export interface TokenCreationOptions {
  tokenName?: string;
  tokenSymbol?: string;
  decimals?: number;
  initialSupply?: number;
  maxSupply?: number;
  memo?: string;
  // Custom operator credentials (optional - will use env vars if not provided)
  operatorId?: string;
  operatorKey?: string;
}

export class HederaTokenError extends Error {
  constructor(message: string, public readonly code?: string) {
    super(message);
    this.name = "HederaTokenError";
  }
}

/**
 * Validates if a Hedera account exists and has sufficient balance
 * @param accountId - The account ID to validate
 * @param client - The Hedera client
 * @returns Promise with validation result
 */
async function validateAccount(
  accountId: string,
  client: Client
): Promise<{ valid: boolean; balance?: number; error?: string }> {
  try {
    const accountInfo = await new AccountInfoQuery()
      .setAccountId(AccountId.fromString(accountId))
      .execute(client);

    const balanceInHbar = accountInfo.balance.toBigNumber().toNumber();

    // Check if account has minimum balance for token creation (at least 1 HBAR)
    if (balanceInHbar < 1) {
      return {
        valid: false,
        balance: balanceInHbar,
        error: `Insufficient balance. Account has ${balanceInHbar} HBAR but needs at least 1 HBAR for token creation.`,
      };
    }

    return {
      valid: true,
      balance: balanceInHbar,
    };
  } catch (error) {
    return {
      valid: false,
      error: `Account validation failed: ${
        error instanceof Error ? error.message : "Unknown error"
      }`,
    };
  }
}

/**
 * Creates a new fungible token on Hedera network
 * @param options - Token configuration and optional operator credentials
 * @returns Promise with token details
 * @throws HederaTokenError if credentials are invalid or token creation fails
 */
export async function createHederaToken(
  options?: TokenCreationOptions
): Promise<HederaTokenResult> {
  let client: Client | null = null;

  try {
    // Determine which credentials to use
    let operatorId: string | undefined;
    let operatorKeyString: string | undefined;

    if (options?.operatorId && options?.operatorKey) {
      // Use provided custom credentials
      operatorId = options.operatorId;
      operatorKeyString = options.operatorKey;
      console.log("Using custom operator credentials");
    } else {
      // Fall back to environment variables
      operatorId = process.env.OPERATOR_ID;
      operatorKeyString = process.env.OPERATOR_KEY;
      console.log("Using environment variable credentials");
    }

    if (!operatorId || !operatorKeyString) {
      throw new HederaTokenError(
        "Operator credentials are required. Please provide operatorId and operatorKey, or set OPERATOR_ID and OPERATOR_KEY environment variables.",
        "CREDENTIALS_REQUIRED"
      );
    }

    // Validate operator ID format
    try {
      AccountId.fromString(operatorId);
    } catch (error) {
      throw new HederaTokenError(
        `Invalid operator ID format: ${operatorId}. Expected format: 0.0.xxxxx`,
        "INVALID_OPERATOR_ID"
      );
    }

    // Parse the private key correctly from hex format
    let operatorKey: PrivateKey;
    try {
      operatorKey = PrivateKey.fromStringECDSA(operatorKeyString);
    } catch (error) {
      throw new HederaTokenError(
        `Invalid operator key format. Please provide a valid hex-encoded private key (starting with 0x).`,
        "INVALID_KEY_FORMAT"
      );
    }

    // Initialize the client for testnet
    try {
      client = Client.forTestnet();
      client.setOperator(operatorId, operatorKey);
    } catch (error) {
      throw new HederaTokenError(
        `Failed to initialize Hedera client: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        "CLIENT_INIT_FAILED"
      );
    }

    // Validate the account exists and has sufficient balance
    console.log("Validating operator account...");
    const validation = await validateAccount(operatorId, client);

    if (!validation.valid) {
      throw new HederaTokenError(
        validation.error || "Account validation failed",
        "ACCOUNT_VALIDATION_FAILED"
      );
    }

    console.log(`Account validated. Balance: ${validation.balance} HBAR`);

    // Generate token keys
    let supplyKey: PrivateKey;
    let adminKey: PrivateKey;

    try {
      supplyKey = PrivateKey.generateECDSA();
      adminKey = supplyKey; // Using same key for simplicity, can be different in production
    } catch (error) {
      throw new HederaTokenError(
        `Failed to generate token keys: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        "KEY_GENERATION_FAILED"
      );
    }

    // Token configuration with defaults
    const tokenName = options?.tokenName || "Demo Token";
    const tokenSymbol = options?.tokenSymbol || "DEMO";
    const decimals = options?.decimals ?? 2;
    const initialSupply = options?.initialSupply || 100_000;
    const maxSupply = options?.maxSupply || 100_000;
    const memo = options?.memo || "Created via Next.js";

    // Build & execute the token creation transaction
    const transaction = new TokenCreateTransaction()
      .setTokenName(tokenName)
      .setTokenSymbol(tokenSymbol)
      .setDecimals(decimals)
      .setInitialSupply(initialSupply)
      .setSupplyType(TokenSupplyType.Finite)
      .setMaxSupply(maxSupply)
      .setTreasuryAccountId(operatorId)
      .setAdminKey(adminKey.publicKey)
      .setSupplyKey(supplyKey.publicKey)
      .setTokenMemo(memo)
      .freezeWith(client);

    const signedTx = await transaction.sign(adminKey);
    const txResponse = await signedTx.execute(client);
    const receipt = await txResponse.getReceipt(client);
    const tokenId = receipt.tokenId;

    if (!tokenId) {
      throw new HederaTokenError(
        "Failed to get token ID from receipt.",
        "TOKEN_ID_MISSING"
      );
    }

    client.close();

    // Return the token details
    return {
      tokenId: tokenId.toString(),
      tokenName,
      tokenSymbol,
      decimals,
      initialSupply,
      maxSupply,
      adminKey: adminKey.publicKey.toString(),
      supplyKey: supplyKey.publicKey.toString(),
      treasuryAccountId: operatorId,
    };
  } catch (error) {
    if (client) {
      client.close();
    }

    if (error instanceof HederaTokenError) {
      throw error;
    }

    throw new HederaTokenError(
      `Error creating token: ${
        error instanceof Error ? error.message : "Unknown error"
      }`,
      "UNKNOWN_ERROR"
    );
  }
}

/**
 * Creates a new Hedera token with network selection
 * @param network - The network to use ('testnet' or 'mainnet')
 * @param options - Token configuration and optional operator credentials
 * @returns Promise with token details
 */
export async function createHederaTokenWithNetwork(
  network: "testnet" | "mainnet" = "testnet",
  options?: TokenCreationOptions
): Promise<HederaTokenResult> {
  let client: Client | null = null;

  try {
    // Determine which credentials to use
    let operatorId: string | undefined;
    let operatorKeyString: string | undefined;

    if (options?.operatorId && options?.operatorKey) {
      operatorId = options.operatorId;
      operatorKeyString = options.operatorKey;
    } else {
      operatorId = process.env.OPERATOR_ID;
      operatorKeyString = process.env.OPERATOR_KEY;
    }

    if (!operatorId || !operatorKeyString) {
      throw new HederaTokenError(
        "Operator credentials are required.",
        "CREDENTIALS_REQUIRED"
      );
    }

    const operatorKey = PrivateKey.fromStringECDSA(operatorKeyString);

    client = network === "mainnet" ? Client.forMainnet() : Client.forTestnet();
    client.setOperator(operatorId, operatorKey);

    // Validate account
    const validation = await validateAccount(operatorId, client);
    if (!validation.valid) {
      throw new HederaTokenError(
        validation.error || "Account validation failed",
        "ACCOUNT_VALIDATION_FAILED"
      );
    }

    const newAccountPrivateKey = PrivateKey.generateECDSA();
    const newAccountPublicKey = newAccountPrivateKey.publicKey;

    const tokenName = options?.tokenName || "Demo Token";
    const tokenSymbol = options?.tokenSymbol || "DEMO";
    const decimals = options?.decimals ?? 2;
    const initialSupply = options?.initialSupply || 100_000;
    const maxSupply = options?.maxSupply || 100_000;
    const memo = options?.memo || `Created on ${network}`;

    const transaction = await new TokenCreateTransaction()
      .setTokenName(tokenName)
      .setTokenSymbol(tokenSymbol)
      .setDecimals(decimals)
      .setInitialSupply(initialSupply)
      .setSupplyType(TokenSupplyType.Finite)
      .setMaxSupply(maxSupply)
      .setTreasuryAccountId(operatorId)
      .setAdminKey(newAccountPublicKey)
      .setSupplyKey(newAccountPublicKey)
      .setTokenMemo(memo)
      .freezeWith(client)
      .sign(newAccountPrivateKey);

    const txResponse = await transaction.execute(client);
    const receipt = await txResponse.getReceipt(client);
    const tokenId = receipt.tokenId;

    if (!tokenId) {
      throw new HederaTokenError(
        "Failed to get token ID from receipt.",
        "TOKEN_ID_MISSING"
      );
    }

    client.close();

    return {
      tokenId: tokenId.toString(),
      tokenName,
      tokenSymbol,
      decimals,
      initialSupply,
      maxSupply,
      adminKey: newAccountPublicKey.toString(),
      supplyKey: newAccountPublicKey.toString(),
      treasuryAccountId: operatorId,
    };
  } catch (error) {
    if (client) {
      client.close();
    }

    if (error instanceof HederaTokenError) {
      throw error;
    }

    throw new HederaTokenError(
      `Error creating token: ${
        error instanceof Error ? error.message : "Unknown error"
      }`,
      "UNKNOWN_ERROR"
    );
  }
}

/**
 * Query token balance from Mirror Node
 * @param tokenId - The token ID to query
 * @param accountId - The account ID to check balance for
 * @returns Promise with balance information
 */
export async function queryTokenBalance(
  tokenId: string,
  accountId: string
): Promise<{ balance: number; symbol?: string } | null> {
  try {
    const mirrorNodeUrl = `https://testnet.mirrornode.hedera.com/api/v1/accounts/${accountId}/tokens?token.id=${tokenId}`;

    const response = await fetch(mirrorNodeUrl);
    if (!response.ok) {
      throw new HederaTokenError(
        `Mirror Node API error: ${response.statusText}`,
        "MIRROR_NODE_ERROR"
      );
    }

    const data = await response.json();

    if (data.tokens && data.tokens.length > 0) {
      return {
        balance: data.tokens[0].balance,
        symbol: data.tokens[0].token_id,
      };
    }

    return null;
  } catch (error) {
    if (error instanceof HederaTokenError) {
      throw error;
    }

    throw new HederaTokenError(
      `Failed to query token balance: ${
        error instanceof Error ? error.message : "Unknown error"
      }`,
      "QUERY_ERROR"
    );
  }
}

// Only run as standalone script if executed directly with Node.js/tsx
if (typeof require !== "undefined" && require.main === module) {
  // Load dotenv for standalone execution
  require("dotenv").config({ path: ".env.local" });

  // Example with custom credentials
  const customCredentials = process.argv.includes("--custom")
    ? {
        operatorId: process.argv[process.argv.indexOf("--custom") + 1],
        operatorKey: process.argv[process.argv.indexOf("--custom") + 2],
      }
    : undefined;

  createHederaToken({
    tokenName: "Demo Token",
    tokenSymbol: "DEMO",
    decimals: 2,
    initialSupply: 100_000,
    maxSupply: 100_000,
    memo: "Created via tutorial",
    ...customCredentials,
  })
    .then(async (result) => {
      console.log("\nFungible token created successfully!");
      console.log("Token ID:", result.tokenId);
      console.log("Token Name:", result.tokenName);
      console.log("Token Symbol:", result.tokenSymbol);
      console.log("Decimals:", result.decimals);
      console.log("Initial Supply:", result.initialSupply);
      console.log("Max Supply:", result.maxSupply);
      console.log("Treasury Account:", result.treasuryAccountId);

      // Wait for Mirror Node to update
      console.log("\nWaiting for Mirror Node to update...");
      await new Promise((resolve) => setTimeout(resolve, 3000));

      // Query balance
      try {
        const balance = await queryTokenBalance(
          result.tokenId,
          result.treasuryAccountId
        );
        if (balance) {
          console.log(
            `\nTreasury holds: ${balance.balance} ${result.tokenSymbol}\n`
          );
        } else {
          console.log("Token balance not yet available in Mirror Node");
        }
      } catch (error) {
        console.log("Could not fetch balance from Mirror Node:", error);
      }
    })
    .catch((error) => {
      console.error("Error creating token:", error);
      process.exit(1);
    });
}
