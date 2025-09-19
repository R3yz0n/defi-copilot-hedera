import { tool } from 'ai';
import { z } from 'zod';

export const swapTokens = tool({
  description:
    'Swap tokens on Uniswap V2. This tool helps users exchange one token for another through decentralized exchanges. Use this when users want to "swap tokens", "exchange tokens", "trade tokens", "convert tokens", or mention token swapping.',
  inputSchema: z.object({
    tokenIn: z.object({
      symbol: z
        .string()
        .describe('Symbol of the input token (e.g., ETH, USDC)'),
      name: z.string().describe('Full name of the input token'),
      address: z.string().describe('Contract address of the input token'),
      decimals: z.number().describe('Number of decimals for the input token'),
      balance: z
        .string()
        .optional()
        .describe('Current balance of the input token'),
      price: z
        .number()
        .optional()
        .describe('Current price of the input token in USD'),
    }),
    tokenOut: z.object({
      symbol: z
        .string()
        .describe('Symbol of the output token (e.g., ETH, USDC)'),
      name: z.string().describe('Full name of the output token'),
      address: z.string().describe('Contract address of the output token'),
      decimals: z.number().describe('Number of decimals for the output token'),
      balance: z
        .string()
        .optional()
        .describe('Current balance of the output token'),
      price: z
        .number()
        .optional()
        .describe('Current price of the output token in USD'),
    }),
    amountIn: z.string().describe('Amount of input token to swap'),
    amountOut: z
      .string()
      .optional()
      .describe('Expected amount of output token (calculated automatically)'),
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
    swapperAddress: z
      .string()
      .describe('The wallet address of the token swapper'),
  }),
  execute: async ({
    tokenIn,
    tokenOut,
    amountIn,
    amountOut,
    slippage,
    deadline,
    swapperAddress,
  }) => {
    try {
      console.log('🔄 Swapping tokens on Uniswap V2...');
      console.log('Token In:', tokenIn.symbol, '- Amount:', amountIn);
      console.log('Token Out:', tokenOut.symbol, '- Expected:', amountOut);
      console.log('Slippage:', slippage, '%');
      console.log('Deadline:', deadline, 'minutes');
      console.log('Swapper Address:', swapperAddress);

      // Return the embedded form configuration
      return {
        success: true,
        requiresFrontend: true,
        message: `I've prepared your token swap form for ${tokenIn.symbol} → ${tokenOut.symbol}:`,
        swapConfig: {
          tokenIn,
          tokenOut,
          amountIn,
          amountOut,
          slippage,
          deadline,
        },
      };
    } catch (error: any) {
      console.error('❌ Error in swapTokens tool:', error);

      return {
        success: false,
        error: error.message || 'Failed to prepare token swap',
        message: `Sorry, I couldn't process your token swap request. Please try again.`,
      };
    }
  },
});
