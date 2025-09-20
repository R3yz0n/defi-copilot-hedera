/**
 * AI Tool Definition for Wallet Balances
 */

import { tool } from 'ai';
import { z } from 'zod';
import { getWalletBalances, getPortfolioSummary } from './get-wallet-balances';
import { serializeBigInt } from '@/lib/utils';

export const walletBalancesTool = tool({
  description:
    'Get wallet balances across supported blockchain networks (Hedera Testnet, Ethereum Sepolia, Base Sepolia). Returns token balances for native currencies and popular ERC-20 tokens.',
  parameters: z.object({
    walletAddress: z
      .string()
      .describe(
        'The wallet address to check balances for (must be a valid Ethereum address format)',
      ),
    chainIds: z
      .array(z.number())
      .optional()
      .describe(
        'Array of chain IDs to check balances on. Defaults to all supported chains: [296, 11155111, 84532]',
      ),
  }),
  execute: async ({ walletAddress, chainIds }) => {
    try {
      const balances = await getWalletBalances({
        walletAddress,
        chainIds,
      });

      const portfolioSummary = getPortfolioSummary(balances);

      const result = {
        success: true,
        walletAddress,
        portfolioSummary,
        balances: balances.map((chainBalance) => ({
          chainId: chainBalance.chainId,
          chainName: chainBalance.chainName,
          address: chainBalance.address,
          balances: chainBalance.balances.map((tokenBalance) => ({
            symbol: tokenBalance.symbol,
            name: tokenBalance.name,
            balance: tokenBalance.formattedBalance,
            address: tokenBalance.address,
            isNative: tokenBalance.isNative,
          })),
        })),
      };

      // Serialize any BigInt values to prevent JSON serialization errors
      return serializeBigInt(result);
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Failed to fetch wallet balances',
        walletAddress,
      };
    }
  },
});
