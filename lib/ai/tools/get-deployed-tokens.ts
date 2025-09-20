/**
 * AI Tool for getting deployed tokens with balances
 */

import { tool } from 'ai';
import { z } from 'zod';
import { getDeployedTokensWithBalancesAction } from '@/app/actions/hedera';

export const getDeployedTokens = tool({
  description:
    'Get tokens that the user has deployed/created themselves with their current wallet balances. Use this when the user specifically asks for "my deployed tokens", "tokens I deployed", "tokens I created", "show my deployed tokens", "get tokens i deployed along with balance", "show all deployed token i deployed", "fetch balances of deployed tokens", or "get my deployed token balances". This tool fetches from the database of tokens the user has deployed and shows their current balances with enhanced formatting.',
  inputSchema: z.object({
    walletAddress: z
      .string()
      .describe('The wallet address to check balances for'),
    limit: z
      .number()
      .optional()
      .describe('Maximum number of tokens to return (default: 20)'),
  }),
  execute: async ({ walletAddress, limit = 20 }) => {
    try {
      const result = await getDeployedTokensWithBalancesAction({
        walletAddress,
        limit,
        offset: 0,
      });

      if (!result.success) {
        return {
          success: false,
          error: result.error || 'Failed to fetch deployed tokens',
          message: `❌ **Error fetching your deployed tokens**

Sorry, I couldn't retrieve your deployed tokens. This might be due to:

• Network connectivity issues
• Wallet connection problems
• Database temporary unavailability

Please try again in a moment, or check your wallet connection.`,
          walletAddress,
        };
      }

      const tokens = result.data || [];

      if (tokens.length === 0) {
        return {
          success: true,
          message: `🚀 **No tokens deployed yet!**

You haven't deployed any tokens yet. Here's how to get started:

1. **Create your first token** using the token creation form
2. **Deploy it to Hedera testnet** with your connected wallet
3. **Track your deployments** and balances here

💡 **Ready to create your first token?** Use the create token functionality to get started!`,
          walletAddress,
          tokens: [],
          totalTokens: 0,
        };
      }

      // Format the response for better readability
      const formattedTokens = tokens.map((token) => ({
        name: token.tokenName,
        symbol: token.tokenSymbol,
        contractAddress: token.contractAddress,
        balance: token.formattedBalance,
        decimals: token.decimals,
        network: token.network,
        hasBalance: Number.parseFloat(token.formattedBalance) > 0,
      }));

      const tokensWithBalance = formattedTokens.filter(
        (token) => token.hasBalance,
      );
      const tokensWithoutBalance = formattedTokens.filter(
        (token) => !token.hasBalance,
      );

      // Create a rich UI response
      const response = {
        success: true,
        walletAddress,
        totalTokens: tokens.length,
        tokensWithBalance: tokensWithBalance.length,
        tokensWithoutBalance: tokensWithoutBalance.length,
        tokens: formattedTokens,
        summary: {
          totalDeployed: tokens.length,
          withBalance: tokensWithBalance.length,
          withoutBalance: tokensWithoutBalance.length,
        },
        // Add simple, sweet message
        message: `🚀 **Your Token Portfolio**

You have **${tokens.length}** deployed tokens with **${tokensWithBalance.length}** active tokens.

${formattedTokens
  .filter((token) => token.hasBalance)
  .map(
    (token) =>
      `• **${token.name}** (${token.symbol}) - ${Number.parseFloat(token.balance).toLocaleString()} ${token.symbol}`,
  )
  .join('\n')}

${tokensWithBalance.length === 0 ? 'No active tokens found. Create your first token to get started!' : 'Great job! Your tokens are ready for trading.'}`,
      };

      return response;
    } catch (error) {
      console.error('Error in getDeployedTokens tool:', error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Unknown error occurred',
        message: `❌ **Unexpected error occurred**

Sorry, something went wrong while fetching your deployed tokens. Please try again or contact support if the issue persists.`,
        walletAddress,
      };
    }
  },
});
