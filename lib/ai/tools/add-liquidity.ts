import { tool } from 'ai';
import { z } from 'zod';

export const addLiquidity = tool({
  description:
    'Add liquidity to a Uniswap V2 pool. This tool helps users provide liquidity to decentralized exchanges by adding equal value of two tokens to a trading pair. Use this when users want to "add liquidity", "provide liquidity", "become a liquidity provider", or "LP".',
  inputSchema: z.object({
    tokenA: z.object({
      symbol: z
        .string()
        .describe('Symbol of the first token (e.g., ETH, USDC)'),
      name: z.string().describe('Full name of the first token'),
      address: z.string().describe('Contract address of the first token'),
      decimals: z.number().describe('Number of decimals for the first token'),
      balance: z
        .string()
        .optional()
        .describe('Current balance of the first token'),
    }),
    tokenB: z.object({
      symbol: z
        .string()
        .describe('Symbol of the second token (e.g., ETH, USDC)'),
      name: z.string().describe('Full name of the second token'),
      address: z.string().describe('Contract address of the second token'),
      decimals: z.number().describe('Number of decimals for the second token'),
      balance: z
        .string()
        .optional()
        .describe('Current balance of the second token'),
    }),
    amountA: z.string().describe('Amount of token A to add to the pool'),
    amountB: z.string().describe('Amount of token B to add to the pool'),
    slippage: z
      .number()
      .optional()
      .describe('Slippage tolerance percentage (default: 0.5)')
      .default(0.5),
    deadline: z
      .number()
      .optional()
      .describe('Transaction deadline in minutes (default: 20)')
      .default(20),
    deployerAddress: z
      .string()
      .describe('The wallet address of the liquidity provider'),
  }),
  execute: async ({
    tokenA,
    tokenB,
    amountA,
    amountB,
    slippage,
    deadline,
    deployerAddress,
  }) => {
    try {
      console.log('💧 Adding liquidity to Uniswap V2 pool...');
      console.log('Token A:', tokenA.symbol, '- Amount:', amountA);
      console.log('Token B:', tokenB.symbol, '- Amount:', amountB);
      console.log('Slippage:', slippage, '%');
      console.log('Deadline:', deadline, 'minutes');
      console.log('Provider Address:', deployerAddress);

      // Return the embedded form configuration
      return {
        success: true,
        requiresFrontend: true,
        message: `I've prepared your liquidity addition form for the ${tokenA.symbol}/${tokenB.symbol} pool:`,
        liquidityConfig: {
          tokenA,
          tokenB,
          amountA,
          amountB,
          slippage,
          deadline,
        },
      };
    } catch (error: any) {
      console.error('❌ Error in addLiquidity tool:', error);

      return {
        success: false,
        error: error.message || 'Failed to prepare liquidity addition',
        message: `Sorry, I couldn't process your liquidity addition request. Please try again.`,
      };
    }
  },
});
