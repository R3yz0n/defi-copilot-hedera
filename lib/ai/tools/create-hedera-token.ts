import { tool } from 'ai';
import { z } from 'zod';
import { createHederaTokenAction } from '@/app/actions/hedera';

export const createHederaToken = tool({
  description:
    'Create a new FUNGIBLE TOKEN (not an account!) on Hedera testnet. Use this ONLY when users want to create a TOKEN/COIN/ASSET. NEVER use this for creating accounts - use createHederaAccount for that. This tool creates tokens like ERC-20 tokens.',
  inputSchema: z.object({
    tokenName: z
      .string()
      .describe('The name of the token')
      .default('Demo Token'),
    tokenSymbol: z.string().describe('The symbol of the token').default('DEMO'),
    decimals: z
      .number()
      .min(0)
      .max(18)
      .describe('Number of decimal places for the token')
      .default(2),
    initialSupply: z
      .number()
      .min(1)
      .describe('Initial supply of tokens to mint')
      .default(100000),
    maxSupply: z
      .number()
      .min(1)
      .describe('Maximum supply of tokens that can ever exist')
      .default(100000),
    memo: z
      .string()
      .describe('Optional memo or description for the token')
      .optional(),
    operatorId: z
      .string()
      .describe('Hedera account ID (format: 0.0.xxxxx)')
      .optional(),
    operatorKey: z
      .string()
      .describe('Hedera private key in hex format (starting with 0x)')
      .optional(),
  }),
  execute: async ({
    tokenName,
    tokenSymbol,
    decimals,
    initialSupply,
    maxSupply,
    memo,
    operatorId,
    operatorKey,
  }) => {
    try {
      console.log('🚀 Creating new Hedera token...');
      console.log('Token Name:', tokenName);
      console.log('Token Symbol:', tokenSymbol);
      console.log('Operator ID:', operatorId || 'Using environment');

      // Ensure maxSupply is at least equal to initialSupply
      const adjustedMaxSupply = Math.max(initialSupply, maxSupply);

      const result = await createHederaTokenAction({
        tokenName,
        tokenSymbol,
        decimals,
        initialSupply,
        maxSupply: adjustedMaxSupply,
        memo: memo || `Token created via AI assistant`,
        operatorId,
        operatorKey,
      });

      if (result.success && result.data) {
        console.log('✅ Hedera token created successfully');

        // Calculate actual token amount considering decimals
        const actualInitialSupply = initialSupply / Math.pow(10, decimals);
        const actualMaxSupply = adjustedMaxSupply / Math.pow(10, decimals);

        return {
          success: true,
          tokenId: result.data.tokenId,
          tokenName: result.data.tokenName,
          tokenSymbol: result.data.tokenSymbol,
          decimals: result.data.decimals,
          initialSupply: result.data.initialSupply,
          maxSupply: result.data.maxSupply,
          treasuryAccountId: result.data.treasuryAccountId,
          message: `✅ Your token "${tokenName}" (${tokenSymbol}) has been created successfully!\n\nToken ID: ${result.data.tokenId}\nTreasury Account: ${result.data.treasuryAccountId}\nInitial Supply: ${actualInitialSupply.toLocaleString()} ${tokenSymbol}\n\nView on HashScan: https://hashscan.io/testnet/token/${result.data.tokenId}`,
          hashscanUrl: `https://hashscan.io/testnet/token/${result.data.tokenId}`,
        };
      } else if (result.requiresCredentials) {
        console.log('⚠️ Credentials required for token creation');

        return {
          success: false,
          requiresCredentials: true,
          error: result.error || 'Credentials required',
          message: `To create a token, I need your Hedera account credentials:\n\n1. Account ID (format: 0.0.xxxxx)\n2. Private Key (hex format starting with 0x)\n\nIf you don't have a Hedera account, I can create one for you first.`,
        };
      } else {
        console.error('❌ Failed to create Hedera token:', result.error);

        let errorMessage = `Sorry, I couldn't create your token "${tokenName}".`;

        if (result.error?.includes('INSUFFICIENT_PAYER_BALANCE')) {
          errorMessage +=
            '\n\nYour account needs at least 1 HBAR for token creation.';
        } else if (result.error?.includes('INVALID_OPERATOR_ID')) {
          errorMessage +=
            '\n\nInvalid account ID format. Use format: 0.0.xxxxx';
        } else if (result.error?.includes('INVALID_KEY_FORMAT')) {
          errorMessage +=
            '\n\nInvalid private key format. Use hex format starting with 0x';
        } else if (result.error?.includes('ACCOUNT_VALIDATION_FAILED')) {
          errorMessage +=
            '\n\nAccount validation failed. Please verify your credentials.';
        } else {
          errorMessage += `\n\nError: ${result.error}`;
        }

        return {
          success: false,
          error: result.error || 'Failed to create token',
          message: errorMessage,
        };
      }
    } catch (error) {
      console.error('❌ Error in createHederaToken tool:', error);

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        message: 'An unexpected error occurred while creating your token.',
      };
    }
  },
});
