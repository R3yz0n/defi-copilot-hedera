'use server';

import { auth } from '@/app/(auth)/auth';
import { createHederaAccount } from '@/lib/hedera/create-account';
import {
  createHederaToken,
  type HederaTokenResult,
} from '@/lib/hedera/create-token';
import {
  saveDeployedToken,
  updateDeployedTokenStatus,
  getDeployedTokensByUserId,
} from '@/lib/db/queries';
import { getDeployedTokensBalances } from '@/lib/token-balance-utils';

/**
 * The function `createHederaAccountAction` creates a Hedera account and returns the account details or
 * an error message.
 * @returns The `createHederaAccountAction` function returns an object with either a `success` key set
 * to `true` and a `data` key containing the result of creating a Hedera account, or a `success` key
 * set to `false` and an `error` key containing the error message if an error occurs during the account
 * creation process.
 */
export async function createHederaAccountAction() {
  try {
    const result = await createHederaAccount();
    console.log('✅ Account created successfully!');
    console.log('Account ID:', result.accountId);
    console.log('Public Key:', result.publicKey);
    console.log('Private Key:', result.privateKey);
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('❌ Error creating Hedera account:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * This TypeScript function creates a Hedera token with specified options and returns a promise with
 * the result or any errors encountered.
 * @param [options] - The `createHederaTokenAction` function takes in an optional `options` object with
 * the following parameters:
 * @returns The function `createHederaTokenAction` returns a Promise that resolves to an object with
 * the following properties:
 * - `success`: A boolean indicating whether the token creation was successful.
 * - `data`: An optional `HederaTokenResult` object containing information about the created token,
 * such as `tokenId`, `tokenName`, `tokenSymbol`, and `treasuryAccountId`.
 * - `error
 */
export async function createHederaTokenAction(options?: {
  tokenName?: string;
  tokenSymbol?: string;
  decimals?: number;
  initialSupply?: number;
  maxSupply?: number;
  memo?: string;
  // Custom operator credentials (optional)
  operatorId?: string;
  operatorKey?: string;
}): Promise<{
  success: boolean;
  data?: HederaTokenResult;
  error?: string;
  requiresCredentials?: boolean;
}> {
  try {
    const result = await createHederaToken(options);
    console.log('✅ Token created successfully!');
    console.log('Token ID:', result.tokenId);
    console.log('Token Name:', result.tokenName);
    console.log('Token Symbol:', result.tokenSymbol);
    console.log('Treasury Account:', result.treasuryAccountId);
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('❌ Error creating Hedera token:', error);

    // Check if error is due to missing credentials
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    const requiresCredentials =
      errorMessage.includes('CREDENTIALS_REQUIRED') ||
      errorMessage.includes('credentials are required');

    return {
      success: false,
      error: errorMessage,
      requiresCredentials,
    };
  }
}

/**
 * Server action to save token deployment data to the database
 */
export async function saveTokenDeploymentAction({
  contractAddress,
  tokenName,
  tokenSymbol,
  initialSupply,
  decimals,
  network,
  transactionHash,
  deployerAddress,
  deploymentStatus,
  gasUsed,
  gasPrice,
}: {
  contractAddress: string;
  tokenName: string;
  tokenSymbol: string;
  initialSupply: string;
  decimals: string;
  network: string;
  transactionHash?: string;
  deployerAddress: string;
  deploymentStatus: 'pending' | 'success' | 'failed';
  gasUsed?: string;
  gasPrice?: string;
}) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: 'User not authenticated',
      };
    }

    const result = await saveDeployedToken({
      contractAddress,
      tokenName,
      tokenSymbol,
      initialSupply,
      decimals,
      network,
      transactionHash,
      deployerAddress,
      userId: session.user.id,
      deploymentStatus,
      gasUsed,
      gasPrice,
    });

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('❌ Error saving token deployment:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Server action to update token deployment status
 */
export async function updateTokenDeploymentStatusAction({
  contractAddress,
  deploymentStatus,
  transactionHash,
  gasUsed,
  gasPrice,
}: {
  contractAddress: string;
  deploymentStatus: 'pending' | 'success' | 'failed';
  transactionHash?: string;
  gasUsed?: string;
  gasPrice?: string;
}) {
  try {
    const result = await updateDeployedTokenStatus({
      contractAddress,
      deploymentStatus,
      transactionHash,
      gasUsed,
      gasPrice,
    });

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('❌ Error updating token deployment status:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Server action to get deployed tokens with current wallet balances
 */
export async function getDeployedTokensWithBalancesAction({
  walletAddress,
  limit = 50,
  offset = 0,
}: {
  walletAddress: string;
  limit?: number;
  offset?: number;
}) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        success: false,
        error: 'User not authenticated',
      };
    }

    // Get deployed tokens from database
    const deployedTokens = await getDeployedTokensByUserId({
      userId: session.user.id,
      limit,
      offset,
    });

    // Get balances for each token
    const tokensWithBalances = await getDeployedTokensBalances(
      deployedTokens,
      walletAddress,
    );

    return {
      success: true,
      data: tokensWithBalances,
    };
  } catch (error) {
    console.error('❌ Error getting deployed tokens with balances:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
