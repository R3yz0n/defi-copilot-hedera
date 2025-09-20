import { tool } from 'ai';
import { z } from 'zod';
import { generateMetaMaskInstructions } from '@/lib/metamask-liquidity';
import { serializeBigInt } from '@/lib/utils';

export const addLiquidity = tool({
  description:
    'Add liquidity to a Uniswap V2 pool using MetaMask wallet. This tool helps users provide liquidity to decentralized exchanges by adding equal value of two tokens to a trading pair. Use this when users want to "add liquidity", "provide liquidity", "become a liquidity provider", "LP", or "add liquidity to pool". This tool will prepare MetaMask transactions for user approval.',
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
    network: z
      .enum(['hedera-testnet', 'ethereum', 'base'])
      .optional()
      .describe('Network to use for the transaction (default: hedera-testnet)')
      .default('hedera-testnet'),
  }),
  execute: async ({
    tokenA,
    tokenB,
    amountA,
    amountB,
    slippage,
    deadline,
    deployerAddress,
    network,
  }) => {
    try {
      console.log('💧 Preparing liquidity addition for MetaMask...');
      console.log('Token A:', tokenA.symbol, '- Amount:', amountA);
      console.log('Token B:', tokenB.symbol, '- Amount:', amountB);
      console.log('Slippage:', slippage, '%');
      console.log('Deadline:', deadline, 'minutes');
      console.log('Provider Address:', deployerAddress);
      console.log('Network:', network);

      // Generate MetaMask transaction instructions
      const instructions = generateMetaMaskInstructions({
        tokenA,
        tokenB,
        amountA,
        amountB,
        slippage,
        deadline,
        routerAddress: '0x4160D2F9ee257Ca085026AdE3644b696A302958a', // Hedera Uniswap V2 Router
        userAddress: deployerAddress,
        network,
      });

      const result = {
        success: true,
        requiresMetaMask: true,
        message: `🚀 **MetaMask Liquidity Addition Ready!**

**Pool:** ${tokenA.symbol}/${tokenB.symbol}
**Amounts:** ${amountA} ${tokenA.symbol} + ${amountB} ${tokenB.symbol}
**Slippage:** ${slippage}%
**Deadline:** ${deadline} minutes
**Network:** ${network}

**Transaction Steps:**
${instructions.steps
  .map(
    (step) =>
      `${step.step}. **${step.title}** - ${step.description}
   Contract: \`${step.contractAddress}\`
   Amount: ${step.amount}`,
  )
  .join('\n\n')}

**Instructions:**
1. Open MetaMask and ensure you're on the ${network} network
2. Approve each transaction when MetaMask prompts you
3. Complete all 3 transactions to add liquidity
4. You'll receive LP tokens representing your liquidity position

**Ready to proceed?** Click the button below to start the MetaMask transactions!`,
        instructions: instructions.steps,
        liquidityData: instructions.liquidityData,
      };

      // Serialize any BigInt values to prevent JSON serialization errors
      return serializeBigInt(result);
    } catch (error: any) {
      console.error('❌ Error in addLiquidity tool:', error);

      return {
        success: false,
        error: error.message || 'Failed to prepare liquidity addition',
        message: `❌ **Liquidity Preparation Failed**

**Error:** ${error.message || 'Unknown error occurred'}

Please check your token addresses and try again.`,
      };
    }
  },
});
