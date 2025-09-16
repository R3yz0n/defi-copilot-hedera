import {
  AccountCreateTransaction,
  Client,
  Hbar,
  PrivateKey,
  type PublicKey,
} from '@hashgraph/sdk';

export interface HederaAccountResult {
  accountId: string;
  publicKey: string;
  privateKey: string;
  evmAddress?: string;
}

export class HederaAccountError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'HederaAccountError';
  }
}

/**
 * Creates a new Hedera account on testnet
 * @returns Promise with account details including accountId, publicKey, and privateKey
 * @throws HederaAccountError if environment variables are missing or account creation fails
 */
export async function createHederaAccount(): Promise<HederaAccountResult> {
  let client: Client | null = null;

  try {
    // Load operator credentials from environment variables
    const operatorId = process.env.OPERATOR_ID;
    const operatorKeyString = process.env.OPERATOR_KEY;

    if (!operatorId || !operatorKeyString) {
      throw new HederaAccountError(
        'Environment variables OPERATOR_ID or OPERATOR_KEY are missing.',
        'INVALID_CONFIG',
      );
    }

    // Parse the private key correctly from hex format
    let operatorKey: PrivateKey;
    try {
      operatorKey = PrivateKey.fromStringECDSA(operatorKeyString);
    } catch (error) {
      throw new HederaAccountError(
        `Invalid operator key format: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'INVALID_KEY_FORMAT',
      );
    }

    // Initialize the client for testnet
    try {
      client = Client.forTestnet();
      client.setOperator(operatorId, operatorKey);
    } catch (error) {
      throw new HederaAccountError(
        `Failed to initialize Hedera client: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'CLIENT_INIT_FAILED',
      );
    }

    // Generate a new key pair
    let newAccountPrivateKey: PrivateKey;
    let newAccountPublicKey: PublicKey;

    try {
      newAccountPrivateKey = PrivateKey.generateECDSA();
      newAccountPublicKey = newAccountPrivateKey.publicKey;
    } catch (error) {
      throw new HederaAccountError(
        `Failed to generate key pair: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'KEY_GENERATION_FAILED',
      );
    }

    // Build & execute the account creation transaction
    const transaction = new AccountCreateTransaction()
      .setKey(newAccountPublicKey) // Use setKey instead of setECDSAKeyWithAlias for compatibility
      .setInitialBalance(new Hbar(20)); // Fund with 20 HBAR

    const txResponse = await transaction.execute(client);
    const receipt = await txResponse.getReceipt(client);
    const newAccountId = receipt.accountId;

    if (!newAccountId) {
      throw new HederaAccountError(
        'Failed to get account ID from receipt.',
        'ACCOUNT_ID_MISSING',
      );
    }

    // Get EVM address
    const evmAddress = `0x${newAccountPublicKey.toEvmAddress()}`;

    client.close();

    // Return the result with all necessary information
    return {
      accountId: newAccountId.toString(),
      publicKey: newAccountPublicKey.toString(),
      privateKey: `0x${newAccountPrivateKey.toStringRaw()}`,
      evmAddress,
    };
  } catch (error) {
    if (client) {
      client.close();
    }

    if (error instanceof HederaAccountError) {
      throw error;
    }

    throw new HederaAccountError(
      `Error creating account: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'UNKNOWN_ERROR',
    );
  }
}

/**
 * Creates a new Hedera account with network selection
 * @param network - The network to use ('testnet' or 'mainnet')
 * @returns Promise with account details
 */
export async function createHederaAccountWithNetwork(
  network: 'testnet' | 'mainnet' = 'testnet',
): Promise<HederaAccountResult> {
  let client: Client | null = null;

  try {
    const operatorId = process.env.OPERATOR_ID;
    const operatorKeyString = process.env.OPERATOR_KEY;

    if (!operatorId || !operatorKeyString) {
      throw new HederaAccountError(
        'Environment variables OPERATOR_ID or OPERATOR_KEY are missing.',
        'INVALID_CONFIG',
      );
    }

    const operatorKey = PrivateKey.fromStringECDSA(operatorKeyString);

    client = network === 'mainnet' ? Client.forMainnet() : Client.forTestnet();
    client.setOperator(operatorId, operatorKey);

    const newAccountPrivateKey = PrivateKey.generateECDSA();
    const newAccountPublicKey = newAccountPrivateKey.publicKey;

    const initialBalance = network === 'mainnet' ? new Hbar(1) : new Hbar(20);

    const transaction = await new AccountCreateTransaction()
      .setKey(newAccountPublicKey)
      .setInitialBalance(initialBalance)
      .execute(client);

    const receipt = await transaction.getReceipt(client);
    const newAccountId = receipt.accountId;

    if (!newAccountId) {
      throw new HederaAccountError(
        'Failed to get account ID from receipt.',
        'ACCOUNT_ID_MISSING',
      );
    }

    const evmAddress = `0x${newAccountPublicKey.toEvmAddress()}`;

    client.close();

    return {
      accountId: newAccountId.toString(),
      publicKey: newAccountPublicKey.toString(),
      privateKey: `0x${newAccountPrivateKey.toStringRaw()}`,
      evmAddress,
    };
  } catch (error) {
    if (client) {
      client.close();
    }

    if (error instanceof HederaAccountError) {
      throw error;
    }

    throw new HederaAccountError(
      `Error creating account: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'UNKNOWN_ERROR',
    );
  }
}

// Only run as standalone script if executed directly with Node.js/tsx
if (typeof require !== 'undefined' && require.main === module) {
  // Load dotenv for standalone execution
  require('dotenv').config({ path: '.env.local' });

  createHederaAccount()
    .then((result) => {
      console.log('\nHedera account created successfully!');
      console.log('Account ID:', result.accountId);
      console.log('Public Key:', result.publicKey);
      console.log('Private Key:', result.privateKey);
      console.log('EVM Address:', result.evmAddress);

      // Optional: Query balance from Mirror Node
      const mirrorNodeUrl = `https://testnet.mirrornode.hedera.com/api/v1/balances?account.id=${result.accountId}`;

      setTimeout(async () => {
        try {
          const response = await fetch(mirrorNodeUrl);
          const data = await response.json();

          if (data.balances && data.balances.length > 0) {
            const balanceInTinybars = data.balances[0].balance;
            const balanceInHbar = balanceInTinybars / 100000000;
            console.log(`\nAccount balance: ${balanceInHbar} ℏ`);
          }
        } catch (error) {
          console.log('Could not fetch balance from Mirror Node');
        }
      }, 6000);
    })
    .catch((error) => {
      console.error('Error creating Hedera account:', error);
      process.exit(1);
    });
}
