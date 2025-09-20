/**
 * Uniswap V2 Utilities
 *
 * Functions for interacting with Uniswap V2 router for adding liquidity
 */

import {
  createPublicClient,
  createWalletClient,
  http,
  parseUnits,
  formatUnits,
  type Address,
} from 'viem';
import { erc20TokenAbi } from '@/helpers/erc20TokenAbi';
import { CHAINS } from '@/lib/constants';

// Uniswap V2 Router ABI (minimal for addLiquidity)
const uniswapV2RouterAbi = [
  {
    type: 'function',
    name: 'addLiquidity',
    inputs: [
      { name: 'tokenA', type: 'address' },
      { name: 'tokenB', type: 'address' },
      { name: 'amountADesired', type: 'uint256' },
      { name: 'amountBDesired', type: 'uint256' },
      { name: 'amountAMin', type: 'uint256' },
      { name: 'amountBMin', type: 'uint256' },
      { name: 'to', type: 'address' },
      { name: 'deadline', type: 'uint256' },
    ],
    outputs: [
      { name: 'amountA', type: 'uint256' },
      { name: 'amountB', type: 'uint256' },
      { name: 'liquidity', type: 'uint256' },
    ],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'factory',
    inputs: [],
    outputs: [{ name: '', type: 'address' }],
    stateMutability: 'view',
  },
] as const;

// Uniswap V2 Factory ABI (minimal for getPair)
const uniswapV2FactoryAbi = [
  {
    type: 'function',
    name: 'getPair',
    inputs: [
      { name: 'tokenA', type: 'address' },
      { name: 'tokenB', type: 'address' },
    ],
    outputs: [{ name: '', type: 'address' }],
    stateMutability: 'view',
  },
] as const;

export interface LiquidityParams {
  tokenA: {
    address: string;
    symbol: string;
    decimals: number;
  };
  tokenB: {
    address: string;
    symbol: string;
    decimals: number;
  };
  amountA: string; // Human readable amount
  amountB: string; // Human readable amount
  slippage: number; // Percentage (e.g., 0.5 for 0.5%)
  deadline: number; // Minutes
  routerAddress: string;
  userAddress: string;
  privateKey: string;
  network: keyof typeof CHAINS;
}

export interface LiquidityResult {
  success: boolean;
  transactionHash?: string;
  amountAUsed?: string;
  amountBUsed?: string;
  liquidityReceived?: string;
  pairAddress?: string;
  error?: string;
}

/**
 * Check if user has sufficient allowance for both tokens
 */
export async function checkTokenAllowances(
  tokenAAddress: string,
  tokenBAddress: string,
  routerAddress: string,
  userAddress: string,
  amountA: bigint,
  amountB: bigint,
  network: keyof typeof CHAINS = 'hedera-testnet',
): Promise<{ tokenA: bigint; tokenB: bigint; needsApproval: boolean }> {
  const networkConfig = CHAINS[network];
  const publicClient = createPublicClient({
    chain: {
      id: networkConfig.id,
      name: networkConfig.name,
      network: networkConfig.network,
      nativeCurrency: networkConfig.nativeCurrency,
      rpcUrls: {
        default: { http: networkConfig.rpcUrls.default },
        public: { http: networkConfig.rpcUrls.public },
      },
    },
    transport: http(networkConfig.rpcUrls.default[0]),
  });

  const [allowanceA, allowanceB] = await Promise.all([
    publicClient.readContract({
      address: tokenAAddress as Address,
      abi: erc20TokenAbi,
      functionName: 'allowance',
      args: [userAddress as Address, routerAddress as Address],
    }),
    publicClient.readContract({
      address: tokenBAddress as Address,
      abi: erc20TokenAbi,
      functionName: 'allowance',
      args: [userAddress as Address, routerAddress as Address],
    }),
  ]);

  const needsApproval =
    (allowanceA as bigint) < amountA || (allowanceB as bigint) < amountB;

  return {
    tokenA: allowanceA as bigint,
    tokenB: allowanceB as bigint,
    needsApproval,
  };
}

/**
 * Approve tokens for router spending
 */
export async function approveTokens(
  tokenAAddress: string,
  tokenBAddress: string,
  routerAddress: string,
  amountA: bigint,
  amountB: bigint,
  privateKey: string,
  network: keyof typeof CHAINS = 'hedera-testnet',
): Promise<{
  success: boolean;
  tokenATxHash?: string;
  tokenBTxHash?: string;
  error?: string;
}> {
  const networkConfig = CHAINS[network];
  const walletClient = createWalletClient({
    chain: {
      id: networkConfig.id,
      name: networkConfig.name,
      network: networkConfig.network,
      nativeCurrency: networkConfig.nativeCurrency,
      rpcUrls: {
        default: { http: networkConfig.rpcUrls.default },
        public: { http: networkConfig.rpcUrls.public },
      },
    },
    transport: http(networkConfig.rpcUrls.default[0]),
    account: privateKey as `0x${string}`,
  });

  try {
    const [tokenATxHash, tokenBTxHash] = await Promise.all([
      walletClient.writeContract({
        address: tokenAAddress as Address,
        abi: erc20TokenAbi,
        functionName: 'approve',
        args: [routerAddress as Address, amountA],
      }),
      walletClient.writeContract({
        address: tokenBAddress as Address,
        abi: erc20TokenAbi,
        functionName: 'approve',
        args: [routerAddress as Address, amountB],
      }),
    ]);

    return {
      success: true,
      tokenATxHash,
      tokenBTxHash,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to approve tokens',
    };
  }
}

/**
 * Add liquidity to Uniswap V2 pool
 */
export async function addLiquidityToPool(
  params: LiquidityParams,
): Promise<LiquidityResult> {
  const {
    tokenA,
    tokenB,
    amountA,
    amountB,
    slippage,
    deadline,
    routerAddress,
    userAddress,
    privateKey,
    network,
  } = params;

  const networkConfig = CHAINS[network];

  // Convert human readable amounts to wei
  const amountADesired = parseUnits(amountA, tokenA.decimals);
  const amountBDesired = parseUnits(amountB, tokenB.decimals);

  // Calculate minimum amounts based on slippage
  const slippageMultiplier = BigInt(Math.floor((100 - slippage) * 100)); // Convert to basis points
  const amountAMin = (amountADesired * slippageMultiplier) / BigInt(10000);
  const amountBMin = (amountBDesired * slippageMultiplier) / BigInt(10000);

  // Calculate deadline
  const deadlineTimestamp = BigInt(
    Math.floor(Date.now() / 1000) + deadline * 60,
  );

  const walletClient = createWalletClient({
    chain: {
      id: networkConfig.id,
      name: networkConfig.name,
      network: networkConfig.network,
      nativeCurrency: networkConfig.nativeCurrency,
      rpcUrls: {
        default: { http: networkConfig.rpcUrls.default },
        public: { http: networkConfig.rpcUrls.public },
      },
    },
    transport: http(networkConfig.rpcUrls.default[0]),
    account: privateKey as `0x${string}`,
  });

  try {
    console.log('🔍 Checking token allowances...');

    // Check allowances first
    const allowances = await checkTokenAllowances(
      tokenA.address,
      tokenB.address,
      routerAddress,
      userAddress,
      amountADesired,
      amountBDesired,
      network,
    );

    if (allowances.needsApproval) {
      console.log('⚠️ Insufficient allowances, approving tokens...');

      const approvalResult = await approveTokens(
        tokenA.address,
        tokenB.address,
        routerAddress,
        amountADesired,
        amountBDesired,
        privateKey,
        network,
      );

      if (!approvalResult.success) {
        return {
          success: false,
          error: `Failed to approve tokens: ${approvalResult.error}`,
        };
      }

      console.log('✅ Tokens approved successfully');
      console.log('Token A approval tx:', approvalResult.tokenATxHash);
      console.log('Token B approval tx:', approvalResult.tokenBTxHash);
    } else {
      console.log('✅ Sufficient allowances found');
    }

    console.log('💧 Adding liquidity to Uniswap V2 pool...');
    console.log(`Token A: ${tokenA.symbol} - Amount: ${amountA}`);
    console.log(`Token B: ${tokenB.symbol} - Amount: ${amountB}`);
    console.log(`Slippage: ${slippage}%`);
    console.log(`Deadline: ${deadline} minutes`);

    // Add liquidity
    const txHash = await walletClient.writeContract({
      address: routerAddress as Address,
      abi: uniswapV2RouterAbi,
      functionName: 'addLiquidity',
      args: [
        tokenA.address as Address,
        tokenB.address as Address,
        amountADesired,
        amountBDesired,
        amountAMin,
        amountBMin,
        userAddress as Address,
        deadlineTimestamp,
      ],
    });

    console.log('✅ Liquidity added successfully!');
    console.log('Transaction hash:', txHash);

    // Get pair address
    const publicClient = createPublicClient({
      chain: {
        id: networkConfig.id,
        name: networkConfig.name,
        network: networkConfig.network,
        nativeCurrency: networkConfig.nativeCurrency,
        rpcUrls: {
          default: { http: networkConfig.rpcUrls.default },
          public: { http: networkConfig.rpcUrls.public },
        },
      },
      transport: http(networkConfig.rpcUrls.default[0]),
    });

    const factoryAddress = await publicClient.readContract({
      address: routerAddress as Address,
      abi: uniswapV2RouterAbi,
      functionName: 'factory',
    });

    const pairAddress = await publicClient.readContract({
      address: factoryAddress as Address,
      abi: uniswapV2FactoryAbi,
      functionName: 'getPair',
      args: [tokenA.address as Address, tokenB.address as Address],
    });

    return {
      success: true,
      transactionHash: txHash,
      amountAUsed: formatUnits(amountADesired, tokenA.decimals),
      amountBUsed: formatUnits(amountBDesired, tokenB.decimals),
      liquidityReceived: '0', // Would need to read from transaction receipt
      pairAddress: pairAddress as string,
    };
  } catch (error: any) {
    console.error('❌ Failed to add liquidity:', error);
    return {
      success: false,
      error: error.message || 'Failed to add liquidity',
    };
  }
}

/**
 * Get pair address for two tokens
 */
export async function getPairAddress(
  tokenAAddress: string,
  tokenBAddress: string,
  routerAddress: string,
  network: keyof typeof CHAINS = 'hedera-testnet',
): Promise<string | null> {
  const networkConfig = CHAINS[network];
  const publicClient = createPublicClient({
    chain: {
      id: networkConfig.id,
      name: networkConfig.name,
      network: networkConfig.network,
      nativeCurrency: networkConfig.nativeCurrency,
      rpcUrls: {
        default: { http: networkConfig.rpcUrls.default },
        public: { http: networkConfig.rpcUrls.public },
      },
    },
    transport: http(networkConfig.rpcUrls.default[0]),
  });

  try {
    const factoryAddress = await publicClient.readContract({
      address: routerAddress as Address,
      abi: uniswapV2RouterAbi,
      functionName: 'factory',
    });

    const pairAddress = await publicClient.readContract({
      address: factoryAddress as Address,
      abi: uniswapV2FactoryAbi,
      functionName: 'getPair',
      args: [tokenAAddress as Address, tokenBAddress as Address],
    });

    return pairAddress as string;
  } catch (error) {
    console.error('Failed to get pair address:', error);
    return null;
  }
}
