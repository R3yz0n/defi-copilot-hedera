/**
 * Token Balance Utilities
 *
 * Functions to get balances of deployed tokens for specific wallet addresses
 */

import { createPublicClient, http, formatUnits, type Address } from 'viem';
import { erc20TokenAbi } from '@/helpers/erc20TokenAbi';
import { CHAINS } from '@/lib/constants';

export interface TokenBalance {
  contractAddress: string;
  tokenName: string;
  tokenSymbol: string;
  decimals: number;
  balance: string;
  formattedBalance: string;
  network: string;
}

/**
 * Get balance of a specific ERC-20 token for a wallet address
 */
export async function getTokenBalance(
  contractAddress: string,
  walletAddress: string,
  network: keyof typeof CHAINS = 'hedera-testnet',
): Promise<TokenBalance | null> {
  try {
    const networkConfig = CHAINS[network];
    const publicClient = createPublicClient({
      chain: {
        id: networkConfig.id,
        name: networkConfig.name,
        network: networkConfig.network,
        nativeCurrency: {
          decimals: networkConfig.nativeCurrency.decimals,
          name: networkConfig.nativeCurrency.name,
          symbol: networkConfig.nativeCurrency.symbol,
        },
        rpcUrls: {
          default: {
            http: networkConfig.rpcUrls.default,
          },
          public: {
            http: networkConfig.rpcUrls.public,
          },
        },
      },
      transport: http(networkConfig.rpcUrls.default[0]),
    });

    // Get token info
    const [name, symbol, decimals, balance] = await Promise.all([
      publicClient.readContract({
        address: contractAddress as Address,
        abi: erc20TokenAbi,
        functionName: 'name',
      }),
      publicClient.readContract({
        address: contractAddress as Address,
        abi: erc20TokenAbi,
        functionName: 'symbol',
      }),
      publicClient.readContract({
        address: contractAddress as Address,
        abi: erc20TokenAbi,
        functionName: 'decimals',
      }),
      publicClient.readContract({
        address: contractAddress as Address,
        abi: erc20TokenAbi,
        functionName: 'balanceOf',
        args: [walletAddress as Address],
      }),
    ]);

    const decimalsNum = Number(decimals);
    const balanceBigInt = balance as bigint;
    const formattedBalance = formatUnits(balanceBigInt, decimalsNum);

    return {
      contractAddress,
      tokenName: name as string,
      tokenSymbol: symbol as string,
      decimals: decimalsNum,
      balance: balanceBigInt.toString(),
      formattedBalance,
      network: networkConfig.name,
    };
  } catch (error) {
    console.error(`Failed to get balance for token ${contractAddress}:`, error);
    return null;
  }
}

/**
 * Get balances for multiple deployed tokens
 */
export async function getDeployedTokensBalances(
  deployedTokens: Array<{
    contractAddress: string;
    tokenName: string;
    tokenSymbol: string;
    decimals: string;
    network: string;
  }>,
  walletAddress: string,
): Promise<TokenBalance[]> {
  const balances: TokenBalance[] = [];

  // Process tokens in parallel for better performance
  const promises = deployedTokens.map(async (token) => {
    try {
      // Skip tokens with invalid contract addresses
      if (!token.contractAddress || token.contractAddress.length < 10) {
        console.warn(
          `Skipping token with invalid contract address: ${token.contractAddress}`,
        );
        return {
          contractAddress: token.contractAddress,
          tokenName: token.tokenName,
          tokenSymbol: token.tokenSymbol,
          decimals: Number.parseInt(token.decimals),
          balance: '0',
          formattedBalance: '0',
          network: token.network,
        };
      }

      const balance = await getTokenBalance(
        token.contractAddress,
        walletAddress,
        token.network as keyof typeof CHAINS,
      );

      if (balance) {
        return balance;
      }

      // Return fallback data if balance fetch fails
      return {
        contractAddress: token.contractAddress,
        tokenName: token.tokenName,
        tokenSymbol: token.tokenSymbol,
        decimals: Number.parseInt(token.decimals),
        balance: '0',
        formattedBalance: '0',
        network: token.network,
      };
    } catch (error) {
      console.error(`Failed to get balance for ${token.tokenSymbol}:`, error);
      return {
        contractAddress: token.contractAddress,
        tokenName: token.tokenName,
        tokenSymbol: token.tokenSymbol,
        decimals: Number.parseInt(token.decimals),
        balance: '0',
        formattedBalance: '0',
        network: token.network,
      };
    }
  });

  const results = await Promise.all(promises);
  balances.push(...results);

  return balances;
}
