/**
 * Token Deployment Library
 *
 * This library handles the deployment of GenericERC20 tokens using the artifact file
 * and integrates with wallet connection for transaction signing.
 */

import {
  createPublicClient,
  createWalletClient,
  http,
  parseUnits,
  getContract,
  type Address,
  custom,
} from 'viem';
import { erc20TokenAbi } from '@/helpers/erc20TokenAbi';
import { erc20TokenByteCode } from '@/helpers/erc20TokenByteCode';
import { CHAINS } from '@/lib/constants';

export interface TokenDeploymentConfig {
  name: string;
  symbol: string;
  initialSupply: string;
  deployerAddress: string;
  network?: keyof typeof CHAINS;
  gasLimit?: number;
  gasPrice?: string;
}

export interface TokenDeploymentResult {
  contractAddress: string;
  transactionHash: string;
  tokenName: string;
  tokenSymbol: string;
  totalSupply: string;
  decimals: number;
  deployer: string;
  network: string;
  timestamp: string;
  config: {
    name: string;
    symbol: string;
    initialSupply: string;
  };
}

/**
 * Validates the deployment configuration
 */
function validateDeploymentConfig(config: TokenDeploymentConfig): void {
  if (!config.name || config.name.length < 2 || config.name.length > 50) {
    throw new Error('Token name must be between 2 and 50 characters');
  }

  if (!config.symbol || config.symbol.length < 2 || config.symbol.length > 10) {
    throw new Error('Token symbol must be between 2 and 10 characters');
  }

  if (!/^[A-Z0-9]+$/.test(config.symbol)) {
    throw new Error(
      'Token symbol must contain only uppercase letters and numbers',
    );
  }

  const supply = Number.parseFloat(config.initialSupply);
  if (Number.isNaN(supply) || supply <= 0 || supply > 1000000000) {
    throw new Error(
      'Initial supply must be a positive number not exceeding 1 billion',
    );
  }

  if (
    !config.deployerAddress ||
    !config.deployerAddress.match(/^0x[a-fA-F0-9]{40}$/)
  ) {
    throw new Error('Invalid deployer address');
  }
}

/**
 * Gets the network configuration based on the selected network
 */
function getNetworkConfig(network = 'hedera-testnet'): {
  rpcUrl: string;
  chainId: number;
  name: string;
} {
  const chainConfig = CHAINS[network];
  if (!chainConfig) {
    // Fallback to Hedera testnet if network not found
    const fallbackConfig = CHAINS['hedera-testnet'];
    return {
      rpcUrl: fallbackConfig.rpcUrls.default[0],
      chainId: fallbackConfig.id,
      name: fallbackConfig.name,
    };
  }

  return {
    rpcUrl: chainConfig.rpcUrls.default[0],
    chainId: chainConfig.id,
    name: chainConfig.name,
  };
}

/**
 * Creates a public client for the specified network
 */
function createPublicClientForNetwork(network = 'hedera-testnet') {
  const config = getNetworkConfig(network);
  return createPublicClient({
    transport: http(config.rpcUrl),
    chain: {
      id: config.chainId,
      name: config.name,
      network: config.name.toLowerCase().replace(' ', '-'),
      nativeCurrency: {
        decimals: 18,
        name: 'HBAR',
        symbol: 'HBAR',
      },
      rpcUrls: {
        default: {
          http: [config.rpcUrl],
        },
        public: {
          http: [config.rpcUrl],
        },
      },
    },
  });
}

/**
 * Estimates gas for the deployment transaction
 */
async function estimateDeploymentGas(
  client: any,
  deployerAddress: string,
  tokenConfig: TokenDeploymentConfig,
): Promise<bigint> {
  try {
    // For now, return a default gas limit since gas estimation is complex with viem
    // In a real implementation, you would use client.estimateContractGas
    return BigInt(tokenConfig.gasLimit || 15_000_000);
  } catch (error) {
    console.warn('Gas estimation failed, using default:', error);
    return BigInt(tokenConfig.gasLimit || 15_000_000);
  }
}

/**
 * Deploys a GenericERC20 token using the provided configuration
 */
export async function deployGenericERC20Token(
  config: TokenDeploymentConfig,
): Promise<TokenDeploymentResult> {
  try {
    // Validate configuration
    validateDeploymentConfig(config);

    // Get network configuration
    const networkConfig = getNetworkConfig(config.network);
    const publicClient = createPublicClientForNetwork(config.network);

    // Check if we're in a browser environment
    if (typeof window === 'undefined') {
      throw new Error(
        'This function must be called from a browser environment',
      );
    }

    // Check if wallet is connected
    if (!window.ethereum) {
      throw new Error(
        'No wallet detected. Please install MetaMask or another Web3 wallet.',
      );
    }

    // Create wallet client using window.ethereum
    const walletClient = createWalletClient({
      transport: custom(window.ethereum as any),
      chain: {
        id: networkConfig.chainId,
        name: networkConfig.name,
        network: networkConfig.name.toLowerCase().replace(' ', '-'),
        nativeCurrency: {
          decimals: 18,
          name: 'HBAR',
          symbol: 'HBAR',
        },
        rpcUrls: {
          default: {
            http: [networkConfig.rpcUrl],
          },
          public: {
            http: [networkConfig.rpcUrl],
          },
        },
      },
    });

    // Get the account from the wallet
    const [account] = await walletClient.getAddresses();

    if (!account) {
      throw new Error('No account found in wallet');
    }

    // Check if wallet is connected to the correct network
    try {
      const chainId = await walletClient.getChainId();
      if (chainId !== networkConfig.chainId) {
        // Try to add the network if it's not already added
        try {
          await (window.ethereum as any).request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: `0x${networkConfig.chainId.toString(16)}`,
                chainName: networkConfig.name,
                nativeCurrency: {
                  name: 'HBAR',
                  symbol: 'HBAR',
                  decimals: 18,
                },
                rpcUrls: [networkConfig.rpcUrl],
                blockExplorerUrls: networkConfig.name.includes('testnet')
                  ? ['https://hashscan.io/testnet']
                  : ['https://hashscan.io'],
              },
            ],
          });
        } catch (addNetworkError: any) {
          console.warn('Could not add network:', addNetworkError);
        }

        throw new Error(
          `Please switch to ${networkConfig.name} (Chain ID: ${networkConfig.chainId}) in your wallet`,
        );
      }
    } catch (chainError: any) {
      console.warn('Could not verify chain ID:', chainError);
      // Continue anyway as some wallets might not support this
    }

    // Verify the account matches the deployer address
    if (account.toLowerCase() !== config.deployerAddress.toLowerCase()) {
      throw new Error(
        'Connected wallet address does not match the deployer address',
      );
    }

    // Deploy the contract using viem
    let contractAddress: `0x${string}`;
    try {
      contractAddress = await walletClient.deployContract({
        abi: erc20TokenAbi,
        bytecode: erc20TokenByteCode as `0x${string}`,
        account: account as Address,
        args: [
          config.name,
          config.symbol,
          parseUnits(config.initialSupply, 18),
        ],
        gas: BigInt(2_000_000), // Fixed gas limit for Hedera
      });
    } catch (deployError: any) {
      console.error('Contract deployment failed:', deployError);
      if (deployError.message?.includes('gas')) {
        throw new Error(
          'Gas estimation failed. Please try again or check your wallet balance.',
        );
      } else if (deployError.message?.includes('user rejected')) {
        throw new Error('Transaction was rejected by user');
      } else if (deployError.message?.includes('insufficient funds')) {
        throw new Error('Insufficient balance for gas fees');
      } else {
        throw new Error(
          `Deployment failed: ${deployError.message || 'Unknown error'}`,
        );
      }
    }

    // Wait for deployment transaction to be mined
    let receipt: any;
    try {
      receipt = await publicClient.waitForTransactionReceipt({
        hash: contractAddress,
      });
    } catch (receiptError: any) {
      console.error('Transaction receipt failed:', receiptError);
      throw new Error(
        `Transaction failed to be mined: ${receiptError.message || 'Unknown error'}`,
      );
    }

    // Get contract instance to verify deployment
    const contract = getContract({
      address: receipt.contractAddress as Address,
      abi: erc20TokenAbi,
      client: publicClient,
    });

    // Verify deployment by calling contract methods
    const [tokenName, tokenSymbol, totalSupply, decimals] = await Promise.all([
      contract.read.name(),
      contract.read.symbol(),
      contract.read.totalSupply(),
      contract.read.decimals(),
    ]);

    // Create deployment result
    const result: TokenDeploymentResult = {
      contractAddress: receipt.contractAddress as `0x${string}`,
      transactionHash: receipt.transactionHash,
      tokenName: tokenName as string,
      tokenSymbol: tokenSymbol as string,
      totalSupply: (totalSupply as bigint).toString(),
      decimals: decimals as number,
      deployer: account as `0x${string}`,
      network: networkConfig.name,
      timestamp: new Date().toISOString(),
      config: {
        name: config.name,
        symbol: config.symbol,
        initialSupply: config.initialSupply,
      },
    };

    return result;
  } catch (error: any) {
    // Provide helpful error messages
    if (error.message.includes('user rejected')) {
      throw new Error('Transaction was rejected by user');
    } else if (error.message.includes('insufficient funds')) {
      throw new Error('Insufficient balance for gas fees');
    } else if (error.message.includes('network')) {
      throw new Error(
        'Network error. Please check your connection and try again',
      );
    } else if (error.message.includes('gas')) {
      throw new Error('Gas estimation failed. Please try again');
    } else if (error.message.includes('nonce')) {
      throw new Error('Transaction nonce error. Please try again');
    }

    throw new Error(error.message || 'Failed to deploy token');
  }
}

/**
 * Gets token information from a deployed contract
 */
export async function getTokenInfo(
  contractAddress: string,
  network = 'hedera-testnet',
): Promise<{
  name: string;
  symbol: string;
  totalSupply: string;
  decimals: number;
  balance: string;
}> {
  try {
    const publicClient = createPublicClientForNetwork(network);
    const contract = getContract({
      address: contractAddress as Address,
      abi: erc20TokenAbi,
      client: publicClient,
    });

    const [name, symbol, totalSupply, decimals] = await Promise.all([
      contract.read.name(),
      contract.read.symbol(),
      contract.read.totalSupply(),
      contract.read.decimals(),
    ]);

    return {
      name: name as string,
      symbol: symbol as string,
      totalSupply: (totalSupply as bigint).toString(),
      decimals: decimals as number,
      balance: '0', // Balance would need a specific address
    };
  } catch (error: any) {
    throw new Error(`Failed to get token info: ${error.message}`);
  }
}

/**
 * Validates if an address is a valid ERC-20 contract
 */
export async function validateERC20Contract(
  contractAddress: string,
  network = 'hedera-testnet',
): Promise<boolean> {
  try {
    const publicClient = createPublicClientForNetwork(network);
    const contract = getContract({
      address: contractAddress as Address,
      abi: erc20TokenAbi,
      client: publicClient,
    });

    // Try to call standard ERC-20 methods
    await Promise.all([
      contract.read.name(),
      contract.read.symbol(),
      contract.read.totalSupply(),
      contract.read.decimals(),
    ]);

    return true;
  } catch (error) {
    return false;
  }
}
