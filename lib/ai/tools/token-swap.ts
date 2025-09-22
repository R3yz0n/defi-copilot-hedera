import { tool } from 'ai';
import { z } from 'zod';
import { createPublicClient, http, formatEther } from 'viem';
import { hederaTestnet } from '@reown/appkit/networks';
import { serializeBigInt } from '@/lib/utils';

// Popular tokens configuration
const POPULAR_TOKENS = {
  HBAR: {
    symbol: 'HBAR',
    name: 'Hedera Hashgraph',
    address: '0x0000000000000000000000000000000000000000', // Native token
    decimals: 18,
    price: 0.05, // Mock price in USD
  },
  USDC: {
    symbol: 'USDC',
    name: 'USD Coin',
    address: '0x1234567890123456789012345678901234567890', // Placeholder
    decimals: 6,
    price: 1.0,
  },
  USDT: {
    symbol: 'USDT',
    name: 'Tether USD',
    address: '0x2345678901234567890123456789012345678901', // Placeholder
    decimals: 6,
    price: 1.0,
  },
  DAI: {
    symbol: 'DAI',
    name: 'Dai Stablecoin',
    address: '0x3456789012345678901234567890123456789012', // Placeholder
    decimals: 18,
    price: 1.0,
  },
  WETH: {
    symbol: 'WETH',
    name: 'Wrapped Ethereum',
    address: '0x4567890123456789012345678901234567890123', // Placeholder
    decimals: 18,
    price: 2500.0,
  },
};

export const tokenSwap = tool({
  description:
    'Swap tokens on Hedera network. Supports popular tokens like HBAR, USDC, USDT, DAI, and WETH. ONLY use this when users explicitly ask to "swap tokens", "exchange tokens", "trade tokens", "convert tokens", or specifically mention wanting to swap between tokens. Do NOT use this tool for general token operations or when users are just asking about tokens.',
  inputSchema: z.object({
    fromToken: z
      .string()
      .describe(
        'The token symbol to swap from (e.g., HBAR, USDC, USDT, DAI, WETH)',
      ),
    toToken: z
      .string()
      .describe(
        'The token symbol to swap to (e.g., HBAR, USDC, USDT, DAI, WETH)',
      ),
    amount: z.number().describe('The amount of tokens to swap'),
    slippage: z
      .number()
      .optional()
      .describe('Slippage tolerance percentage (default: 0.5)'),
    walletAddress: z
      .string()
      .describe('The wallet address to perform the swap from'),
  }),
  execute: async ({
    fromToken,
    toToken,
    amount,
    slippage = 0.5,
    walletAddress,
  }) => {
    try {
      // Validate tokens
      const fromTokenInfo =
        POPULAR_TOKENS[fromToken as keyof typeof POPULAR_TOKENS];
      const toTokenInfo =
        POPULAR_TOKENS[toToken as keyof typeof POPULAR_TOKENS];

      if (!fromTokenInfo) {
        throw new Error(
          `Unsupported token: ${fromToken}. Supported tokens: ${Object.keys(POPULAR_TOKENS).join(', ')}`,
        );
      }

      if (!toTokenInfo) {
        throw new Error(
          `Unsupported token: ${toToken}. Supported tokens: ${Object.keys(POPULAR_TOKENS).join(', ')}`,
        );
      }

      if (fromToken === toToken) {
        throw new Error('Cannot swap a token for itself');
      }

      if (amount <= 0) {
        throw new Error('Amount must be greater than 0');
      }

      // Create a public client for Hedera testnet
      const publicClient = createPublicClient({
        chain: hederaTestnet,
        transport: http(),
      });

      // Check wallet balance for the from token
      let balance: bigint;
      if (fromToken === 'HBAR') {
        balance = await publicClient.getBalance({
          address: walletAddress as `0x${string}`,
        });
      } else {
        // For ERC-20 tokens, we would need to call the balanceOf function
        // For now, we'll simulate this
        balance = BigInt(Math.floor(Math.random() * 1000000000000000000)); // Mock balance
      }

      const balanceInTokens = Number(formatEther(balance));

      if (balanceInTokens < amount) {
        throw new Error(
          `Insufficient balance. You have ${balanceInTokens.toFixed(6)} ${fromToken}, but trying to swap ${amount} ${fromToken}`,
        );
      }

      // Simulate getting a quote (in a real implementation, this would call a DEX API)
      const exchangeRate = getExchangeRate(fromToken, toToken);
      const outputAmount = amount * exchangeRate;
      const priceImpact = calculatePriceImpact(amount, exchangeRate);
      const minimumReceived = outputAmount * (1 - slippage / 100);
      const gasEstimate = 0.001; // Mock gas estimate

      // Simulate the swap transaction
      const transactionHash = `0x${Math.random().toString(16).substring(2, 66)}`;

      // Return the swap component for frontend rendering
      return {
        success: true,
        requiresFrontend: true,
        component: 'Swap',
        message: `I've prepared the swap interface for you to exchange ${amount} ${fromToken} → ${toToken}. The swap component will load all your tokens from localStorage and allow you to perform the exchange through MetaMask.`,
        swapConfig: {
          fromToken: fromTokenInfo.symbol,
          toToken: toTokenInfo.symbol,
          amount: amount.toString(),
          slippage,
          network: 'Hedera Testnet',
        },
      };
    } catch (error) {
      console.error('Token swap error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Swap failed',
        timestamp: new Date().toISOString(),
      };
    }
  },
});

// Helper function to get exchange rate (mock implementation)
function getExchangeRate(fromToken: string, toToken: string): number {
  const rates: Record<string, Record<string, number>> = {
    HBAR: {
      USDC: 20, // 1 HBAR = 20 USDC
      USDT: 20,
      DAI: 20,
      WETH: 0.00002,
    },
    USDC: {
      HBAR: 0.05, // 1 USDC = 0.05 HBAR
      USDT: 1,
      DAI: 1,
      WETH: 0.0004,
    },
    USDT: {
      HBAR: 0.05,
      USDC: 1,
      DAI: 1,
      WETH: 0.0004,
    },
    DAI: {
      HBAR: 0.05,
      USDC: 1,
      USDT: 1,
      WETH: 0.0004,
    },
    WETH: {
      HBAR: 50000, // 1 WETH = 50000 HBAR
      USDC: 2500,
      USDT: 2500,
      DAI: 2500,
    },
  };

  return rates[fromToken]?.[toToken] || 1;
}

// Helper function to calculate price impact (mock implementation)
function calculatePriceImpact(amount: number, exchangeRate: number): number {
  // Simple mock calculation - larger amounts have higher price impact
  const baseImpact = 0.1; // 0.1% base impact
  const amountImpact = Math.min(amount / 1000, 2); // Up to 2% additional impact
  return baseImpact + amountImpact;
}

// Tool to get token balances
export const getTokenBalances = tool({
  description:
    'Get balances for popular tokens only (HBAR, USDC, USDT, etc.) in a wallet. Use this for general token balance checks, NOT for tokens the user has deployed themselves.',
  inputSchema: z.object({
    walletAddress: z
      .string()
      .describe('The wallet address to check balances for'),
  }),
  execute: async ({ walletAddress }) => {
    try {
      const publicClient = createPublicClient({
        chain: hederaTestnet,
        transport: http(),
      });

      const balances: any[] = [];

      // Get HBAR balance (native token)
      const hbarBalance = await publicClient.getBalance({
        address: walletAddress as `0x${string}`,
      });

      // Convert BigInt to string to avoid serialization issues
      const hbarBalanceFormatted = formatEther(hbarBalance);
      const hbarBalanceNumber = Number(hbarBalanceFormatted);

      balances.push({
        symbol: 'HBAR',
        name: 'Hedera Hashgraph',
        balance: hbarBalanceNumber,
        balanceFormatted: hbarBalanceNumber.toFixed(6),
        usdValue: hbarBalanceNumber * POPULAR_TOKENS.HBAR.price,
        address: POPULAR_TOKENS.HBAR.address,
        decimals: POPULAR_TOKENS.HBAR.decimals,
      });

      // For ERC-20 tokens, we would need to call balanceOf for each token
      // For now, we'll simulate these balances
      const mockBalances = [
        { symbol: 'USDC', amount: Math.random() * 1000 },
        { symbol: 'USDT', amount: Math.random() * 1000 },
        { symbol: 'DAI', amount: Math.random() * 1000 },
        { symbol: 'WETH', amount: Math.random() * 10 },
      ];

      for (const mockBalance of mockBalances) {
        const tokenInfo =
          POPULAR_TOKENS[mockBalance.symbol as keyof typeof POPULAR_TOKENS];
        balances.push({
          symbol: mockBalance.symbol,
          name: tokenInfo.name,
          balance: mockBalance.amount,
          balanceFormatted: mockBalance.amount.toFixed(6),
          usdValue: mockBalance.amount * tokenInfo.price,
          address: tokenInfo.address,
          decimals: tokenInfo.decimals,
        });
      }

      const totalValue = balances.reduce(
        (sum, token) => sum + token.usdValue,
        0,
      );

      const result = {
        success: true,
        walletAddress,
        balances,
        totalValue,
        network: 'Hedera Testnet',
        timestamp: new Date().toISOString(),
      };

      // Serialize any BigInt values to prevent JSON serialization errors
      return serializeBigInt(result);
    } catch (error) {
      console.error('Get token balances error:', error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Failed to fetch balances',
        timestamp: new Date().toISOString(),
      };
    }
  },
});
