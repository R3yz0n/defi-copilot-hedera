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

export async function createHederaAccount(): Promise<HederaAccountResult> {
  let /* The `client` variable in the provided TypeScript code is used to interact with the Hedera
  network. It is an instance of the `Client` class from the `@hashgraph/sdk` library. The
  `client` is responsible for managing the connection to the network, setting the operator
  (account used to pay for transactions), executing transactions (such as creating new
  accounts), and retrieving transaction receipts. */
    client: Client | null = null;

  try {
    const operatorId = process.env.OPERATOR_ID;
    const operatorKey = process.env.OPERATOR_KEY;

    if (!operatorId || !operatorKey) {
      throw new HederaAccountError(
        'Environment variables OPERATOR_ID or OPERATOR_KEY are missing or invalid.',
        'INVALID_CONFIG',
      );
    }

    try {
      client = Client.forTestnet();
    } catch (error) {
      throw new HederaAccountError(
        `Failed to initialize Hedera client: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
        'CLIENT_INIT_FAILED',
      );
    }

    try {
      client.setOperator(operatorId, operatorKey);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '';

      if (errorMessage.includes('INVALID_SIGNATURE')) {
        throw new HederaAccountError(
          'Mismatch between operator key and ID. Verify OPERATOR_ID and OPERATOR_KEY.',
          'INVALID_SIGNATURE',
        );
      }

      if (
        errorMessage.includes('INVALID_ACCOUNT_ID') ||
        errorMessage.includes('INVALID_PRIVATE_KEY')
      ) {
        throw new HederaAccountError(
          'Check environment variable values for OPERATOR_ID and OPERATOR_KEY.',
          'INVALID_CREDENTIALS',
        );
      }

      throw new HederaAccountError(
        `Failed to set operator: ${errorMessage}`,
        'OPERATOR_SET_FAILED',
      );
    }

    let newAccountPrivateKey: PrivateKey;
    let newAccountPublicKey: PublicKey;

    try {
      newAccountPrivateKey = PrivateKey.generateECDSA();
      newAccountPublicKey = newAccountPrivateKey.publicKey;
    } catch (error) {
      throw new HederaAccountError(
        `Failed to generate key pair: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
        'KEY_GENERATION_FAILED',
      );
    }

    if (!newAccountPublicKey) {
      throw new HederaAccountError(
        'Failed to generate public key for new account.',
        'KEY_REQUIRED',
      );
    }

    const transaction = await new AccountCreateTransaction()
      .setKey(newAccountPublicKey)
      .setInitialBalance(new Hbar(10))
      .execute(client);

    const receipt = await transaction.getReceipt(client);
    const newAccountId = receipt.accountId;

    if (!newAccountId) {
      throw new HederaAccountError(
        'Failed to get account ID from receipt.',
        'ACCOUNT_ID_MISSING',
      );
    }

    client.close();

    return {
      accountId: newAccountId.toString(),
      publicKey: newAccountPublicKey.toString(),
      privateKey: newAccountPrivateKey.toString(),
    };
  } catch (error) {
    if (client) {
      client.close();
    }

    if (error instanceof HederaAccountError) {
      throw error;
    }

    throw new HederaAccountError(
      `Error creating account: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`,
      'UNKNOWN_ERROR',
    );
  }
}

export async function createHederaAccountWithNetwork(
  network: 'testnet' | 'mainnet' = 'testnet',
): Promise<HederaAccountResult> {
  let client: Client | null = null;

  try {
    const operatorId = process.env.OPERATOR_ID;
    const operatorKey = process.env.OPERATOR_KEY;

    if (!operatorId || !operatorKey) {
      throw new HederaAccountError(
        'Environment variables OPERATOR_ID or OPERATOR_KEY are missing.',
        'INVALID_CONFIG',
      );
    }

    client = network === 'mainnet' ? Client.forMainnet() : Client.forTestnet();
    client.setOperator(operatorId, operatorKey);

    const newAccountPrivateKey = PrivateKey.generateECDSA();
    const newAccountPublicKey = newAccountPrivateKey.publicKey;

    const initialBalance = network === 'mainnet' ? new Hbar(1) : new Hbar(30);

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

    client.close();

    return {
      accountId: newAccountId.toString(),
      publicKey: newAccountPublicKey.toString(),
      privateKey: newAccountPrivateKey.toString(),
    };
  } catch (error) {
    if (client) {
      client.close();
    }

    if (error instanceof HederaAccountError) {
      throw error;
    }

    throw new HederaAccountError(
      `Error creating account: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`,
      'UNKNOWN_ERROR',
    );
  }
}
