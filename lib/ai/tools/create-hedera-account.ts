import { tool } from 'ai';
import { z } from 'zod';
import { createHederaAccountAction } from '@/app/actions/hedera';

export const createHederaAccount = tool({
  description:
    'Create a new Hedera account on the testnet with initial balance',
  inputSchema: z.object({
    trigger: z
      .string()
      .describe('User request to create a Hedera account')
      .optional(),
  }),
  execute: async () => {
    try {
      console.log('🚀 Creating new Hedera account...');

      const result = await createHederaAccountAction();

      if (result.success && result.data) {
        console.log('✅ Hedera account created successfully');

        return {
          success: true,
          accountId: result.data.accountId,
          publicKey: result.data.publicKey,
          privateKey: result.data.privateKey,
          message: 'Your new Hedera account has been created successfully!',
          network: 'Hedera Testnet',
          initialBalance: '10 HBAR',
          timestamp: new Date().toISOString(),
        };
      } else {
        console.error('❌ Failed to create Hedera account:', result.error);

        return {
          success: false,
          error: result.error || 'Failed to create Hedera account',
          message:
            'Sorry, I encountered an error while creating your Hedera account. Please try again.',
          timestamp: new Date().toISOString(),
        };
      }
    } catch (error) {
      console.error('❌ Error in createHederaAccount tool:', error);

      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Unknown error occurred',
        message:
          'An unexpected error occurred while creating your Hedera account. Please try again later.',
        timestamp: new Date().toISOString(),
      };
    }
  },
});
