import { tool } from 'ai';
import { z } from 'zod';

export const swapTokens = tool({
  description:
    'Swap tokens on Uniswap V2. This tool helps users exchange one token for another through decentralized exchanges. ONLY use this when users explicitly ask to "swap tokens", "exchange tokens", "trade tokens", "convert tokens", or specifically mention wanting to swap between tokens. Do NOT use this tool for general token operations or when users are just asking about tokens.',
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

      // Return the swap component for frontend rendering
      return {
        success: true,
        requiresFrontend: true,
        component: 'Swap',
        message: `I've prepared the swap interface for you to exchange ${tokenIn.symbol} → ${tokenOut.symbol}. The swap component will load all your tokens from localStorage and allow you to perform the exchange through MetaMask.`,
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
