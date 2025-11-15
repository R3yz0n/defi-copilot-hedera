/**
 * MetaMask Liquidity Utilities
 *
 * Client-side functions for adding liquidity using MetaMask wallet
 */

import {
  createPublicClient,
  http,
  parseUnits,
  formatUnits,
  type Address,
} from 'viem';
import { erc20TokenAbi } from '@/helpers/erc20TokenAbi';
import { CHAINS } from '@/lib/constants';

/**
 * Check if a token has sufficient approval for the router
 */
export async function checkTokenApproval({
  tokenAddress,
  ownerAddress,
  spenderAddress,
  requiredAmount,
  chainId,
}: {
  tokenAddress: string;
  ownerAddress: string;
  spenderAddress: string;
  requiredAmount: string;
  chainId: number;
}): Promise<{ hasApproval: boolean; currentAllowance: string }> {
  try {
    // Convert chain ID to chain key
    const chainKey =
      chainId === 296
        ? 'hedera-testnet'
        : chainId === 1
          ? 'ethereum-sepolia'
          : chainId === 84532
            ? 'base-sepolia'
            : `chain-${chainId}`;

    const chainConfig = CHAINS[chainKey];
    if (!chainConfig) {
      throw new Error(`Unsupported chain: ${chainId} (key: ${chainKey})`);
    }

    const publicClient = createPublicClient({
      chain: chainConfig as any, // Type assertion for compatibility
      transport: http(chainConfig.rpcUrls.default[0]),
    });

    const currentAllowance = (await publicClient.readContract({
      address: tokenAddress as Address,
      abi: erc20TokenAbi,
      functionName: 'allowance',
      args: [ownerAddress as Address, spenderAddress as Address],
    })) as bigint;

    const hasApproval = currentAllowance >= BigInt(requiredAmount);

    return {
      hasApproval,
      currentAllowance: currentAllowance.toString(),
    };
  } catch (error) {
    console.error('Error checking token approval:', error);
    return {
      hasApproval: false,
      currentAllowance: '0',
    };
  }
}

/**
 * Get current allowance for a token (without checking if sufficient)
 */
export async function getTokenAllowance({
  tokenAddress,
  ownerAddress,
  spenderAddress,
  chainId,
}: {
  tokenAddress: string;
  ownerAddress: string;
  spenderAddress: string;
  chainId: number;
}): Promise<string> {
  try {
    // Convert chain ID to chain key
    const chainKey =
      chainId === 296
        ? 'hedera-testnet'
        : chainId === 1
          ? 'ethereum-sepolia'
          : chainId === 84532
            ? 'base-sepolia'
            : `chain-${chainId}`;

    const chainConfig = CHAINS[chainKey];
    if (!chainConfig) {
      throw new Error(`Unsupported chain: ${chainId} (key: ${chainKey})`);
    }

    const publicClient = createPublicClient({
      chain: chainConfig as any,
      transport: http(chainConfig.rpcUrls.default[0]),
    });

    const allowance = (await publicClient.readContract({
      address: tokenAddress as Address,
      abi: erc20TokenAbi,
      functionName: 'allowance',
      args: [ownerAddress as Address, spenderAddress as Address],
    })) as bigint;

    return allowance.toString();
  } catch (error) {
    console.error('Error getting token allowance:', error);
    return '0';
  }
}

/**
 * Check if multiple tokens have sufficient approval
 */
export async function checkMultipleTokenApprovals({
  tokens,
  ownerAddress,
  spenderAddress,
  chainId,
}: {
  tokens: Array<{
    address: string;
    symbol: string;
    requiredAmount: string;
  }>;
  ownerAddress: string;
  spenderAddress: string;
  chainId: number;
}): Promise<
  Array<{
    tokenAddress: string;
    symbol: string;
    hasApproval: boolean;
    currentAllowance: string;
    requiredAmount: string;
  }>
> {
  try {
    // Convert chain ID to chain key
    const chainKey =
      chainId === 296
        ? 'hedera-testnet'
        : chainId === 1
          ? 'ethereum-sepolia'
          : chainId === 84532
            ? 'base-sepolia'
            : `chain-${chainId}`;

    const chainConfig = CHAINS[chainKey];
    if (!chainConfig) {
      throw new Error(`Unsupported chain: ${chainId} (key: ${chainKey})`);
    }

    const publicClient = createPublicClient({
      chain: chainConfig as any,
      transport: http(chainConfig.rpcUrls.default[0]),
    });

    // Check all tokens in parallel
    const approvalChecks = await Promise.all(
      tokens.map(async (token) => {
        try {
          const currentAllowance = (await publicClient.readContract({
            address: token.address as Address,
            abi: erc20TokenAbi,
            functionName: 'allowance',
            args: [ownerAddress as Address, spenderAddress as Address],
          })) as bigint;

          const hasApproval = currentAllowance >= BigInt(token.requiredAmount);

          return {
            tokenAddress: token.address,
            symbol: token.symbol,
            hasApproval,
            currentAllowance: currentAllowance.toString(),
            requiredAmount: token.requiredAmount,
          };
        } catch (error) {
          console.error(`Error checking approval for ${token.symbol}:`, error);
          return {
            tokenAddress: token.address,
            symbol: token.symbol,
            hasApproval: false,
            currentAllowance: '0',
            requiredAmount: token.requiredAmount,
          };
        }
      }),
    );

    return approvalChecks;
  } catch (error) {
    console.error('Error checking multiple token approvals:', error);
    return tokens.map((token) => ({
      tokenAddress: token.address,
      symbol: token.symbol,
      hasApproval: false,
      currentAllowance: '0',
      requiredAmount: token.requiredAmount,
    }));
  }
}

/**
 * Check if token has infinite approval (max uint256)
 */
export async function checkInfiniteApproval({
  tokenAddress,
  ownerAddress,
  spenderAddress,
  chainId,
}: {
  tokenAddress: string;
  ownerAddress: string;
  spenderAddress: string;
  chainId: number;
}): Promise<boolean> {
  try {
    const allowance = await getTokenAllowance({
      tokenAddress,
      ownerAddress,
      spenderAddress,
      chainId,
    });

    // Check if allowance is max uint256 (2^256 - 1)
    const maxUint256 =
      '115792089237316195423570985008687907853269984665640564039457584007913129639935';
    return allowance === maxUint256;
  } catch (error) {
    console.error('Error checking infinite approval:', error);
    return false;
  }
}

/**
 * Format allowance for display (with decimals)
 */
export function formatAllowance({
  allowance,
  decimals,
  symbol,
}: {
  allowance: string;
  decimals: number;
  symbol: string;
}): string {
  try {
    const formatted = formatUnits(BigInt(allowance), decimals);
    return `${formatted} ${symbol}`;
  } catch (error) {
    console.error('Error formatting allowance:', error);
    return `${allowance} ${symbol}`;
  }
}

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

export interface MetaMaskLiquidityParams {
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
  network: keyof typeof CHAINS;
}

export interface MetaMaskLiquidityResult {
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
export async function checkTokenAllowancesMetaMask(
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
 * Get pair address for two tokens
 */
export async function getPairAddressMetaMask(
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

/**
 * Get pool reserves for a Uniswap V2 pair
 */
const uniswapV2PairAbi = [
  {
    type: 'function',
    name: 'getReserves',
    inputs: [],
    outputs: [
      { name: 'reserve0', type: 'uint112' },
      { name: 'reserve1', type: 'uint112' },
      { name: 'blockTimestampLast', type: 'uint32' },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'token0',
    inputs: [],
    outputs: [{ name: '', type: 'address' }],
    stateMutability: 'view',
  },
] as const;

export async function getPoolReserves(
  pairAddress: string,
  tokenAAddress: string,
  tokenBAddress: string,
  network: keyof typeof CHAINS = 'hedera-testnet',
): Promise<{ reserveA: bigint; reserveB: bigint; ratio: number } | null> {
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
    // Get token0 address to determine reserve order
    const token0Address = await publicClient.readContract({
      address: pairAddress as Address,
      abi: uniswapV2PairAbi,
      functionName: 'token0',
    });

    // Get reserves
    const reserves = await publicClient.readContract({
      address: pairAddress as Address,
      abi: uniswapV2PairAbi,
      functionName: 'getReserves',
    });

    const [reserve0, reserve1] = reserves;

    // Determine which reserve is tokenA and which is tokenB
    const isTokenAFirst = token0Address.toLowerCase() === tokenAAddress.toLowerCase();
    const reserveA = isTokenAFirst ? reserve0 : reserve1;
    const reserveB = isTokenAFirst ? reserve1 : reserve0;

    // Calculate ratio (reserveB / reserveA)
    const ratio = reserveA > 0n ? Number(reserveB) / Number(reserveA) : 0;

    return { reserveA, reserveB, ratio };
  } catch (error) {
    console.error('Failed to get pool reserves:', error);
    return null;
  }
}

/**
 * Prepare liquidity addition data for MetaMask execution
 */
export function prepareLiquidityData(params: MetaMaskLiquidityParams) {
  const {
    tokenA,
    tokenB,
    amountA,
    amountB,
    slippage,
    deadline,
    routerAddress,
    userAddress,
  } = params;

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

  return {
    amountADesired: amountADesired.toString(),
    amountBDesired: amountBDesired.toString(),
    amountAMin: amountAMin.toString(),
    amountBMin: amountBMin.toString(),
    deadlineTimestamp: deadlineTimestamp.toString(),
    // Contract call data for addLiquidity
    contractCall: {
      address: routerAddress as Address,
      abi: uniswapV2RouterAbi,
      functionName: 'addLiquidity',
      args: [
        tokenA.address as Address,
        tokenB.address as Address,
        amountADesired.toString(),
        amountBDesired.toString(),
        amountAMin.toString(),
        amountBMin.toString(),
        userAddress as Address,
        deadlineTimestamp.toString(),
      ],
    },
    // Approval data for both tokens
    approvals: [
      {
        address: tokenA.address as Address,
        abi: erc20TokenAbi,
        functionName: 'approve',
        args: [routerAddress as Address, amountADesired.toString()],
      },
      {
        address: tokenB.address as Address,
        abi: erc20TokenAbi,
        functionName: 'approve',
        args: [routerAddress as Address, amountBDesired.toString()],
      },
    ],
  };
}

/**
 * Generate MetaMask transaction instructions
 */
export function generateMetaMaskInstructions(params: MetaMaskLiquidityParams) {
  const liquidityData = prepareLiquidityData(params);

  return {
    steps: [
      {
        step: 1,
        title: 'Approve Token A',
        description: `Approve ${params.tokenA.symbol} for Uniswap V2 Router`,
        contractAddress: params.tokenA.address,
        functionName: 'approve',
        args: [params.routerAddress, liquidityData.amountADesired],
        amount: `${params.amountA} ${params.tokenA.symbol}`,
      },
      {
        step: 2,
        title: 'Approve Token B',
        description: `Approve ${params.tokenB.symbol} for Uniswap V2 Router`,
        contractAddress: params.tokenB.address,
        functionName: 'approve',
        args: [params.routerAddress, liquidityData.amountBDesired],
        amount: `${params.amountB} ${params.tokenB.symbol}`,
      },
      {
        step: 3,
        title: 'Add Liquidity',
        description: `Add liquidity to ${params.tokenA.symbol}/${params.tokenB.symbol} pool`,
        contractAddress: params.routerAddress,
        functionName: 'addLiquidity',
        args: [
          params.tokenA.address,
          params.tokenB.address,
          liquidityData.amountADesired,
          liquidityData.amountBDesired,
          liquidityData.amountAMin,
          liquidityData.amountBMin,
          params.userAddress,
          liquidityData.deadlineTimestamp,
        ],
        amount: `${params.amountA} ${params.tokenA.symbol} + ${params.amountB} ${params.tokenB.symbol}`,
      },
    ],
    liquidityData,
  };
}
