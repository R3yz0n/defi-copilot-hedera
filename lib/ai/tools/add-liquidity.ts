import { tool } from 'ai';
import { z } from 'zod';
import {
  generateMetaMaskInstructions,
  checkMultipleTokenApprovals,
  checkInfiniteApproval,
  formatAllowance,
  getPairAddressMetaMask,
  getPoolReserves,
} from '@/lib/metamask-liquidity';
import { serializeBigInt } from '@/lib/utils';
import { parseUnits } from 'viem';

/**
 * Convert human-readable amount to wei
 */
function convertToWei(amount: string, decimals: number): string {
  try {
    // Check if amount is already in wei format (no decimal point and large number)
    if (!amount.includes('.') && amount.length > 10) {
      return amount; // Already in wei
    }

    // Convert from human-readable format to wei
    return parseUnits(amount, decimals).toString();
  } catch (error) {
    console.error('Error converting amount to wei:', error);
    return amount; // Return original if conversion fails
  }
}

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

      // Get chain ID for the network
      const chainId =
        network === 'hedera-testnet'
          ? 296
          : network === 'ethereum'
            ? 1
            : network === 'base'
              ? 8453
              : 296;

      const routerAddress = '0x4160D2F9ee257Ca085026AdE3644b696A302958a'; // Hedera Uniswap V2 Router

      // Convert amounts to wei for approval checking
      const amountAWei = convertToWei(amountA, tokenA.decimals);
      const amountBWei = convertToWei(amountB, tokenB.decimals);

      // Check if pool already exists and validate ratio
      console.log('🔍 Checking if pool exists and validating ratio...');
      const pairAddress = await getPairAddressMetaMask(
        tokenA.address,
        tokenB.address,
        routerAddress,
        network,
      );

      if (pairAddress && pairAddress !== '0x0000000000000000000000000000000000000000') {
        // Pool exists, check the ratio
        const poolReserves = await getPoolReserves(
          pairAddress,
          tokenA.address,
          tokenB.address,
          network,
        );

        if (poolReserves) {
          // Calculate user's desired ratio
          const amountANum = parseFloat(amountA);
          const amountBNum = parseFloat(amountB);
          const userRatio = amountANum > 0 ? amountBNum / amountANum : 0;
          const poolRatio = poolReserves.ratio;

          // Allow 5% tolerance for ratio matching
          const ratioTolerance = 0.05;
          const ratioDifference = Math.abs(userRatio - poolRatio) / poolRatio;

          console.log('📊 Pool ratio check:', {
            poolRatio: poolRatio.toFixed(6),
            userRatio: userRatio.toFixed(6),
            ratioDifference: (ratioDifference * 100).toFixed(2) + '%',
          });

          if (ratioDifference > ratioTolerance) {
            // Ratio doesn't match - create detailed error message
            const exampleAmountA = 1;
            const exampleAmountB = poolRatio * exampleAmountA;
            
            const errorMessage = `❌ **Ratio Mismatch Error**

**Why this happens:**
Uniswap V2 pools maintain a constant price ratio. When you add liquidity to an existing pool, you must maintain the same ratio as the pool's current reserves. Adding liquidity with a different ratio would change the pool's price, which is not allowed.

**Current Pool Ratio:**
The ${tokenA.symbol}/${tokenB.symbol} pool currently has a ratio of **1 ${tokenA.symbol} : ${poolRatio.toFixed(4)} ${tokenB.symbol}**

**Your Attempted Ratio:**
You tried to add liquidity with a ratio of **1 ${tokenA.symbol} : ${userRatio.toFixed(4)} ${tokenB.symbol}**

**Solution:**
To add liquidity to this existing pool, you must use the same ratio as the pool (1:${poolRatio.toFixed(4)}).

**Examples with correct amounts:**

1. If you want to add **1 ${tokenA.symbol}**, you need to add **${exampleAmountB.toFixed(4)} ${tokenB.symbol}**
   - Ratio: 1 ${tokenA.symbol} : ${exampleAmountB.toFixed(4)} ${tokenB.symbol} ✅

2. If you want to add **10 ${tokenA.symbol}**, you need to add **${(10 * poolRatio).toFixed(4)} ${tokenB.symbol}**
   - Ratio: 10 ${tokenA.symbol} : ${(10 * poolRatio).toFixed(4)} ${tokenB.symbol} ✅

3. If you want to add **${exampleAmountB.toFixed(4)} ${tokenB.symbol}**, you need to add **1 ${tokenA.symbol}**
   - Ratio: 1 ${tokenA.symbol} : ${exampleAmountB.toFixed(4)} ${tokenB.symbol} ✅

**Note:** If you want a different ratio (1:${userRatio.toFixed(4)}), you would need to create a new pool, but Uniswap V2 only allows one pool per token pair.`;

            return {
              success: false,
              error: 'Ratio mismatch',
              message: errorMessage,
            };
          }
        }
      }

      console.log('🔍 Checking token approvals...');
      console.log('Amount A:', amountA, '->', amountAWei, 'wei');
      console.log('Amount B:', amountB, '->', amountBWei, 'wei');

      // Use the new multiple token approval checking system
      const approvalResults = await checkMultipleTokenApprovals({
        tokens: [
          {
            address: tokenA.address,
            symbol: tokenA.symbol,
            requiredAmount: amountAWei,
          },
          {
            address: tokenB.address,
            symbol: tokenB.symbol,
            requiredAmount: amountBWei,
          },
        ],
        ownerAddress: deployerAddress,
        spenderAddress: routerAddress,
        chainId,
      });

      const tokenAApproval = approvalResults[0];
      const tokenBApproval = approvalResults[1];

      console.log('Token A approval:', tokenAApproval);
      console.log('Token B approval:', tokenBApproval);

      // Check for infinite approvals
      const [tokenAInfinite, tokenBInfinite] = await Promise.all([
        checkInfiniteApproval({
          tokenAddress: tokenA.address,
          ownerAddress: deployerAddress,
          spenderAddress: routerAddress,
          chainId,
        }),
        checkInfiniteApproval({
          tokenAddress: tokenB.address,
          ownerAddress: deployerAddress,
          spenderAddress: routerAddress,
          chainId,
        }),
      ]);

      // Format allowances for display
      const tokenAFormatted = formatAllowance({
        allowance: tokenAApproval.currentAllowance,
        decimals: tokenA.decimals,
        symbol: tokenA.symbol,
      });

      const tokenBFormatted = formatAllowance({
        allowance: tokenBApproval.currentAllowance,
        decimals: tokenB.decimals,
        symbol: tokenB.symbol,
      });

      // Generate MetaMask transaction instructions
      const instructions = generateMetaMaskInstructions({
        tokenA,
        tokenB,
        amountA,
        amountB,
        slippage,
        deadline,
        routerAddress,
        userAddress: deployerAddress,
        network,
      });

      // Determine which steps are needed based on approval status
      const neededSteps = [];
      let stepNumber = 1;

      if (!tokenAApproval.hasApproval) {
        neededSteps.push({
          step: stepNumber++,
          title: 'Approve Token A',
          description: `Approve ${tokenA.symbol} for Uniswap V2 Router`,
          contractAddress: tokenA.address,
          functionName: 'approve',
          args: [routerAddress, amountAWei],
          amount: `${formatAllowance({ allowance: amountAWei, decimals: tokenA.decimals, symbol: tokenA.symbol })}`,
          status: 'pending',
          currentAllowance: tokenAApproval.currentAllowance,
        });
      }

      if (!tokenBApproval.hasApproval) {
        neededSteps.push({
          step: stepNumber++,
          title: 'Approve Token B',
          description: `Approve ${tokenB.symbol} for Uniswap V2 Router`,
          contractAddress: tokenB.address,
          functionName: 'approve',
          args: [routerAddress, amountBWei],
          amount: `${formatAllowance({ allowance: amountBWei, decimals: tokenB.decimals, symbol: tokenB.symbol })}`,
          status: 'pending',
          currentAllowance: tokenBApproval.currentAllowance,
        });
      }

      // Add liquidity step (only if both tokens are approved)
      const canAddLiquidity =
        tokenAApproval.hasApproval && tokenBApproval.hasApproval;

      if (canAddLiquidity) {
        neededSteps.push({
          step: stepNumber,
          title: 'Add Liquidity',
          description: `Add liquidity to ${tokenA.symbol}/${tokenB.symbol} pool`,
          contractAddress: routerAddress,
          functionName: 'addLiquidity',
          args: [
            tokenA.address,
            tokenB.address,
            amountAWei,
            amountBWei,
            instructions.liquidityData.amountAMin,
            instructions.liquidityData.amountBMin,
            deployerAddress,
            instructions.liquidityData.deadlineTimestamp,
          ],
          amount: `${formatAllowance({ allowance: amountAWei, decimals: tokenA.decimals, symbol: tokenA.symbol })} + ${formatAllowance({ allowance: amountBWei, decimals: tokenB.decimals, symbol: tokenB.symbol })}`,
          status: 'ready',
        });
      }

      const result = {
        success: true,
        requiresMetaMask: true,
        canAddLiquidity,
        approvalStatus: {
          tokenA: {
            hasApproval: tokenAApproval.hasApproval,
            currentAllowance: tokenAApproval.currentAllowance,
            requiredAmount: amountAWei,
            formattedAllowance: tokenAFormatted,
            isInfinite: tokenAInfinite,
            symbol: tokenA.symbol,
            decimals: tokenA.decimals,
          },
          tokenB: {
            hasApproval: tokenBApproval.hasApproval,
            currentAllowance: tokenBApproval.currentAllowance,
            requiredAmount: amountBWei,
            formattedAllowance: tokenBFormatted,
            isInfinite: tokenBInfinite,
            symbol: tokenB.symbol,
            decimals: tokenB.decimals,
          },
        },
        message: '',
        instructions: neededSteps,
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
