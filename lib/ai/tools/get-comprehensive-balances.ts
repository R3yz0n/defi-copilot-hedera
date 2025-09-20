/**
 * AI Tool for getting comprehensive wallet balances including popular tokens and deployed tokens
 */

import { tool } from 'ai';
import { z } from 'zod';
import { getWalletBalances } from '@/lib/ai/tools/get-wallet-balances';
import { getDeployedTokensWithBalancesAction } from '@/app/actions/hedera';
import { serializeBigInt } from '@/lib/utils';

export const getComprehensiveBalances = tool({
  description:
    'Get comprehensive wallet balances including popular tokens (HBAR, USDC, USDT, etc.) AND tokens you have deployed. Use this when the user asks for "all my token balances", "check my wallet balance", "show all balances", "comprehensive balance check", or wants to see both popular tokens and deployed tokens together. Do NOT use this for requests specifically about deployed tokens only.',
  inputSchema: z.object({
    walletAddress: z
      .string()
      .describe('The wallet address to check balances for'),
    chainIds: z
      .array(z.number())
      .optional()
      .describe(
        'Array of chain IDs to check balances on. Defaults to Hedera Testnet only',
      ),
    includeDeployedTokens: z
      .boolean()
      .optional()
      .default(true)
      .describe('Whether to include tokens you have deployed'),
  }),
  execute: async ({
    walletAddress,
    chainIds,
    includeDeployedTokens = true,
  }) => {
    try {
      const results: any = {
        success: true,
        walletAddress,
        popularTokens: [],
        deployedTokens: [],
        summary: {
          totalPopularTokens: 0,
          totalDeployedTokens: 0,
          tokensWithBalance: 0,
        },
      };

      // Get popular token balances
      const popularTokenBalances = await getWalletBalances({
        walletAddress,
        chainIds: chainIds || [296], // Default to Hedera Testnet
        hederaOnly: !chainIds, // If no chainIds specified, use Hedera only
      });

      if (popularTokenBalances.length > 0) {
        const hederaBalances = popularTokenBalances.find(
          (chain) => chain.chainId === 296,
        );
        if (hederaBalances) {
          results.popularTokens = hederaBalances.balances.map((token) => ({
            name: token.name,
            symbol: token.symbol,
            address: token.address,
            balance: token.formattedBalance,
            isNative: token.isNative,
            hasBalance: Number.parseFloat(token.formattedBalance) > 0,
          }));
        }
      }

      // Get deployed tokens if requested
      if (includeDeployedTokens) {
        const deployedResult = await getDeployedTokensWithBalancesAction({
          walletAddress,
          limit: 50,
          offset: 0,
        });

        if (deployedResult.success && deployedResult.data) {
          results.deployedTokens = deployedResult.data.map((token) => ({
            name: token.tokenName,
            symbol: token.tokenSymbol,
            contractAddress: token.contractAddress,
            balance: token.formattedBalance,
            decimals: token.decimals,
            network: token.network,
            hasBalance: Number.parseFloat(token.formattedBalance) > 0,
          }));
        }
      }

      // Calculate summary
      const allTokens = [...results.popularTokens, ...results.deployedTokens];
      results.summary = {
        totalPopularTokens: results.popularTokens.length,
        totalDeployedTokens: results.deployedTokens.length,
        tokensWithBalance: allTokens.filter((token) => token.hasBalance).length,
        totalTokens: allTokens.length,
      };

      // Add helpful message with enhanced formatting
      if (results.summary.tokensWithBalance === 0) {
        results.message = `🔍 **No token balances found**

This wallet doesn't have any token balances on the checked networks. Make sure you're checking the right wallet address and network.`;
      } else {
        const popularWithBalance = results.popularTokens.filter(
          (token: any) => token.hasBalance,
        ).length;
        const deployedWithBalance = results.deployedTokens.filter(
          (token: any) => token.hasBalance,
        ).length;

        results.message = `💰 **Your Complete Portfolio**

**Total Assets:** ${results.summary.totalTokens} tokens
**Active Assets:** ${results.summary.tokensWithBalance} tokens

${
  results.popularTokens.filter((token: any) => token.hasBalance).length > 0
    ? `**Popular Tokens:**
${results.popularTokens
  .filter((token: any) => token.hasBalance)
  .map(
    (token: any) =>
      `• ${token.symbol} - ${Number.parseFloat(token.balance).toLocaleString()}`,
  )
  .join('\n')}

`
    : ''
}${
  results.deployedTokens.filter((token: any) => token.hasBalance).length > 0
    ? `**Your Deployed Tokens:**
${results.deployedTokens
  .filter((token: any) => token.hasBalance)
  .map(
    (token: any) =>
      `• ${token.name} (${token.symbol}) - ${Number.parseFloat(token.balance).toLocaleString()}`,
  )
  .join('\n')}

`
    : ''
}${results.summary.tokensWithBalance === 0 ? 'No active tokens found. Start by creating your first token!' : 'Your portfolio looks great! All tokens are active and ready.'}`;
      }

      // Serialize any BigInt values to prevent JSON serialization errors
      return serializeBigInt(results);
    } catch (error) {
      console.error('Error in getComprehensiveBalances tool:', error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Unknown error occurred',
        message: `❌ **Error fetching wallet balances**

Sorry, I couldn't retrieve your wallet balances. This might be due to:

• Network connectivity issues
• Wallet connection problems
• Blockchain network unavailability

Please try again in a moment, or check your wallet connection.`,
        walletAddress,
      };
    }
  },
});
