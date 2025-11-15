'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAccount, useWriteContract, useWaitForTransactionReceipt, usePublicClient } from 'wagmi';
import { getTokenBalance } from '@/lib/token-balance-utils';
import { checkTokenAllowancesMetaMask, getPairAddressMetaMask, getPoolReserves } from '@/lib/metamask-liquidity';
import { parseUnits, formatUnits, type Address } from 'viem';
import { erc20TokenAbi } from '@/helpers/erc20TokenAbi';

const HEDERA_ROUTER_ADDRESS = '0x4160D2F9ee257Ca085026AdE3644b696A302958a';

interface TokenInfo {
  address: Address;
  symbol: string;
  decimals: number;
  balance: string;
}

interface SwapConfig {
  tokenIn: {
    symbol: string;
    name: string;
    address: string;
    decimals: number;
    balance?: string;
    price?: number;
  };
  tokenOut: {
    symbol: string;
    name: string;
    address: string;
    decimals: number;
    balance?: string;
    price?: number;
  };
  amountIn?: string;
  amountOut?: string;
  slippage?: number;
  deadline?: number;
}

interface SwapProps {
  swapConfig?: SwapConfig;
}

enum SwapStep {
  INITIAL,
  CHECKING_ALLOWANCE,
  APPROVAL_NEEDED,
  APPROVAL_PENDING,
  APPROVAL_CONFIRMED,
  SWAP_READY,
  SWAP_PENDING,
  SWAP_CONFIRMED,
  ERROR,
}

export default function Swap({ swapConfig }: SwapProps = {}) {
  const { address: userAddress, isConnected } = useAccount();
  const publicClient = usePublicClient();
  const { data: hash, writeContract, isPending, error, reset } = useWriteContract();

  // Helper function to format balance to 3 decimal places
  const formatBalance = (balance: string): string => {
    const num = parseFloat(balance);
    if (isNaN(num)) return balance;
    return num.toFixed(3);
  };

  const [userTokens, setUserTokens] = useState<TokenInfo[]>([]);
  const [fromToken, setFromToken] = useState<TokenInfo | null>(null);
  const [toToken, setToToken] = useState<TokenInfo | null>(null);
  const [fromAmount, setFromAmount] = useState('');
  const [toAmount, setToAmount] = useState('');
  const [swapError, setSwapError] = useState('');
  const [currentSwapStep, setCurrentSwapStep] = useState<SwapStep>(SwapStep.INITIAL);
  const [swapSuccessHash, setSwapSuccessHash] = useState<`0x${string}` | null>(null);
  const [isCalculatingFrom, setIsCalculatingFrom] = useState(false); // Track if calculating from "To" amount
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash });

  // Load user's deployed tokens
  useEffect(() => {
    const loadTokens = async () => {
      if (!userAddress) return;
      const storedTokenAddresses = JSON.parse(localStorage.getItem('deployedTokens') || '[]') as Address[];
      const fetchedTokens: TokenInfo[] = [];
      const validAddresses: Address[] = [];
      
      // If swapConfig is provided, ensure those tokens are included
      const tokensToLoad = new Set<Address>(storedTokenAddresses);
      if (swapConfig?.tokenIn?.address) {
        tokensToLoad.add(swapConfig.tokenIn.address as Address);
      }
      if (swapConfig?.tokenOut?.address) {
        tokensToLoad.add(swapConfig.tokenOut.address as Address);
      }
      
      for (const addr of Array.from(tokensToLoad)) {
        // Validate address format
        if (!addr || typeof addr !== 'string' || !addr.startsWith('0x') || addr.length !== 42) {
          console.warn('Invalid address format:', addr);
          continue;
        }
        
        validAddresses.push(addr as Address);
        
        try {
          const tokenData = await getTokenBalance(addr, userAddress);
          if (tokenData) {
            fetchedTokens.push({
              address: tokenData.contractAddress as Address,
              symbol: tokenData.tokenSymbol,
              decimals: tokenData.decimals,
              balance: tokenData.formattedBalance,
            });
          } else if (swapConfig) {
            // If token not found but is in swapConfig, create TokenInfo from swapConfig
            const isTokenIn = swapConfig.tokenIn?.address?.toLowerCase() === addr.toLowerCase();
            const isTokenOut = swapConfig.tokenOut?.address?.toLowerCase() === addr.toLowerCase();
            if (isTokenIn || isTokenOut) {
              const tokenData = isTokenIn ? swapConfig.tokenIn : swapConfig.tokenOut;
              fetchedTokens.push({
                address: addr as Address,
                symbol: tokenData.symbol,
                decimals: tokenData.decimals,
                balance: tokenData.balance || '0',
              });
            }
          }
        } catch (error) {
          console.error('Error loading token balance for address:', addr, error);
          // If swapConfig provided and token load failed, still add it from swapConfig
          if (swapConfig) {
            const isTokenIn = swapConfig.tokenIn?.address?.toLowerCase() === addr.toLowerCase();
            const isTokenOut = swapConfig.tokenOut?.address?.toLowerCase() === addr.toLowerCase();
            if (isTokenIn || isTokenOut) {
              const tokenData = isTokenIn ? swapConfig.tokenIn : swapConfig.tokenOut;
              fetchedTokens.push({
                address: addr as Address,
                symbol: tokenData.symbol,
                decimals: tokenData.decimals,
                balance: tokenData.balance || '0',
              });
            }
          }
        }
      }
      
      // Clean up localStorage by removing invalid addresses (only from original stored addresses)
      const originalAddresses = storedTokenAddresses.filter(addr => 
        addr && typeof addr === 'string' && addr.startsWith('0x') && addr.length === 42
      );
      if (originalAddresses.length !== storedTokenAddresses.length) {
        localStorage.setItem('deployedTokens', JSON.stringify(originalAddresses));
        console.log('Cleaned up invalid addresses from localStorage');
      }
      
      setUserTokens(fetchedTokens);
    };
    loadTokens();
  }, [userAddress, swapConfig]);

  // Get real expected output using router's getAmountsOut (accounts for price impact)
  const getRealExpectedOutput = useCallback(async (amountIn: number): Promise<number | null> => {
    if (!fromToken || !toToken || !publicClient || amountIn <= 0) return null;

    try {
      // Determine swap direction
      const [pairAddressForward, pairAddressReverse] = await Promise.all([
        getPairAddressMetaMask(fromToken.address, toToken.address, HEDERA_ROUTER_ADDRESS, 'hedera-testnet'),
        getPairAddressMetaMask(toToken.address, fromToken.address, HEDERA_ROUTER_ADDRESS, 'hedera-testnet'),
      ]);

      const hasForwardLiquidity = pairAddressForward && pairAddressForward !== '0x0000000000000000000000000000000000000000';
      const hasReverseLiquidity = pairAddressReverse && pairAddressReverse !== '0x0000000000000000000000000000000000000000';

      if (!hasForwardLiquidity && !hasReverseLiquidity) return null;

      // Determine path based on liquidity direction
      const path = hasForwardLiquidity
        ? [fromToken.address, toToken.address]
        : [toToken.address, fromToken.address];

      // Convert amount to wei
      const amountInWei = parseUnits(amountIn.toString(), fromToken.decimals);

      // Call router's getAmountsOut to get real expected output
      const amounts = await publicClient.readContract({
        address: HEDERA_ROUTER_ADDRESS as Address,
        abi: [
          {
            type: 'function',
            name: 'getAmountsOut',
            inputs: [
              { name: 'amountIn', type: 'uint256' },
              { name: 'path', type: 'address[]' },
            ],
            outputs: [{ name: 'amounts', type: 'uint256[]' }],
            stateMutability: 'view',
          },
        ],
        functionName: 'getAmountsOut',
        args: [amountInWei, path],
      });

      if (!amounts || amounts.length < 2) return null;

      // Get the output amount (last element in the array)
      const amountOutWei = amounts[amounts.length - 1];
      
      // Convert back to human-readable format
      const amountOut = parseFloat(formatUnits(amountOutWei, toToken.decimals));

      return amountOut;
    } catch (error) {
      console.error('Error getting real expected output:', error);
      return null;
    }
  }, [fromToken, toToken, publicClient]);

  // Calculate "To" amount when "From" amount changes
  const calculateToAmount = useCallback(async () => {
    if (!fromToken || !toToken || !fromAmount || parseFloat(fromAmount) <= 0 || isCalculatingFrom) {
      return;
    }

    try {
      const amountIn = parseFloat(fromAmount);
      if (amountIn <= 0) {
        setToAmount('');
        return;
      }

      // Get real expected output using getAmountsOut (accounts for price impact)
      const realOutput = await getRealExpectedOutput(amountIn);
      if (realOutput === null) {
        // Fallback to conservative estimate if pool doesn't exist or call fails
        const estimated = amountIn * 0.85;
        setToAmount(estimated.toFixed(6));
        return;
      }

      // Use the real expected output from getAmountsOut
      setToAmount(realOutput.toFixed(6));
    } catch (err) {
      console.error('Error calculating to amount:', err);
      setToAmount('');
    }
  }, [fromToken, toToken, fromAmount, isCalculatingFrom, getRealExpectedOutput]);

  // Calculate "From" amount when "To" amount changes (uses pool ratio as approximation)
  const calculateFromAmount = useCallback(async () => {
    if (!fromToken || !toToken || !toAmount || parseFloat(toAmount) <= 0 || !isCalculatingFrom) {
      return;
    }

    try {
      const amountOut = parseFloat(toAmount);
      if (amountOut <= 0) {
        setFromAmount('');
        return;
      }

      // For reverse calculation, use pool reserves to get approximate ratio
      // This is an approximation - the real amount will be calculated in handleExecuteSwap
      const [pairAddressForward, pairAddressReverse] = await Promise.all([
        getPairAddressMetaMask(fromToken.address, toToken.address, HEDERA_ROUTER_ADDRESS, 'hedera-testnet'),
        getPairAddressMetaMask(toToken.address, fromToken.address, HEDERA_ROUTER_ADDRESS, 'hedera-testnet'),
      ]);

      const pairAddress = pairAddressForward && pairAddressForward !== '0x0000000000000000000000000000000000000000'
        ? pairAddressForward
        : pairAddressReverse && pairAddressReverse !== '0x0000000000000000000000000000000000000000'
        ? pairAddressReverse
        : null;

      if (!pairAddress) {
        // Fallback to conservative estimate if pool doesn't exist
        const estimated = amountOut / 0.85;
        setFromAmount(estimated.toFixed(6));
        return;
      }

      const reserves = await getPoolReserves(
        pairAddress,
        fromToken.address,
        toToken.address,
        'hedera-testnet'
      );

      if (!reserves || reserves.ratio === 0) {
        const estimated = amountOut / 0.85;
        setFromAmount(estimated.toFixed(6));
        return;
      }

      // Approximate input needed (will be refined in handleExecuteSwap with getAmountsOut)
      const approximateAmountIn = amountOut / reserves.ratio;
      setFromAmount(approximateAmountIn.toFixed(6));
    } catch (err) {
      console.error('Error calculating from amount:', err);
      setFromAmount('');
    }
  }, [fromToken, toToken, toAmount, isCalculatingFrom]);

  // Auto-calculate when fromAmount changes
  useEffect(() => {
    if (!isCalculatingFrom) {
      calculateToAmount();
    }
  }, [calculateToAmount, isCalculatingFrom]);

  // Auto-calculate when toAmount changes
  useEffect(() => {
    if (isCalculatingFrom) {
      calculateFromAmount();
    }
  }, [calculateFromAmount, isCalculatingFrom]);

  // Auto-fill tokens from swapConfig when available
  useEffect(() => {
    if (swapConfig && !fromToken && !toToken) {
      // Find matching tokens by address in userTokens
      const tokenInMatch = userTokens.find(
        t => t.address.toLowerCase() === swapConfig.tokenIn.address.toLowerCase()
      );
      const tokenOutMatch = userTokens.find(
        t => t.address.toLowerCase() === swapConfig.tokenOut.address.toLowerCase()
      );

      // If tokens found in userTokens, use them; otherwise create TokenInfo from swapConfig
      if (tokenInMatch) {
        setFromToken(tokenInMatch);
      } else if (swapConfig.tokenIn.address) {
        // Create TokenInfo from swapConfig if not found in userTokens
        setFromToken({
          address: swapConfig.tokenIn.address as Address,
          symbol: swapConfig.tokenIn.symbol,
          decimals: swapConfig.tokenIn.decimals,
          balance: swapConfig.tokenIn.balance || '0',
        });
      }

      if (tokenOutMatch) {
        setToToken(tokenOutMatch);
      } else if (swapConfig.tokenOut.address) {
        // Create TokenInfo from swapConfig if not found in userTokens
        setToToken({
          address: swapConfig.tokenOut.address as Address,
          symbol: swapConfig.tokenOut.symbol,
          decimals: swapConfig.tokenOut.decimals,
          balance: swapConfig.tokenOut.balance || '0',
        });
      }
    }
  }, [swapConfig, userTokens, fromToken, toToken]);

  // Log when transaction hash is received
  useEffect(() => {
    if (hash) {
      console.log('📝 Transaction hash received:', hash);
    }
  }, [hash]);

  // Handle transaction confirmations
  useEffect(() => {
    if (isConfirmed && hash) {
      console.log('✅ Transaction confirmed:', hash);
      if (currentSwapStep === SwapStep.APPROVAL_PENDING) {
        setCurrentSwapStep(SwapStep.APPROVAL_CONFIRMED);
        // Reset wagmi hook after approval to allow next transaction
        // Add delay to ensure nonce is updated on-chain before next transaction
        setTimeout(() => {
          console.log('🔄 Resetting writeContract hook after approval...');
          reset();
          // Wait additional time for nonce to update before allowing swap
          setTimeout(() => {
            console.log('✅ Approval confirmed, ready for swap. Nonce should be updated.');
            setCurrentSwapStep(SwapStep.SWAP_READY);
          }, 2000); // 2 second delay to ensure nonce is updated
        }, 1000);
      } else if (currentSwapStep === SwapStep.SWAP_PENDING) {
        setCurrentSwapStep(SwapStep.SWAP_CONFIRMED);
        setSwapSuccessHash(hash || null); // Store the successful swap hash
        window.dispatchEvent(new Event('storage')); // Trigger balance refresh in TokenList
        // Reset form and state after a short delay for user to see success
        setTimeout(() => {
          setFromAmount('');
          setToAmount('');
          setCurrentSwapStep(SwapStep.INITIAL);
          setSwapSuccessHash(null);
          reset();
        }, 3000); // 3 second delay
      }
    }
  }, [isConfirmed, currentSwapStep, reset, hash]);

  // Handle transaction errors with detailed logging
  useEffect(() => {
    if (error) {
      console.error('❌ Transaction Error:', {
        message: error.message,
        name: error.name,
        cause: error.cause,
        stack: error.stack,
        fullError: error,
      });
      setCurrentSwapStep(SwapStep.ERROR);
      setSwapError(error.message || 'Transaction failed or was dropped. Please try again.');
      // Reset the writeContract hook to clear error state
      setTimeout(() => {
        console.log('🔄 Resetting writeContract hook after error...');
        reset();
      }, 1000);
    }
  }, [error, reset]);

  const handleInitiateSwap = async () => {
    if (!userAddress || !fromToken || !toToken || (!fromAmount && !toAmount)) {
      setSwapError('Please enter an amount in either field and connect wallet.');
      return;
    }

    // Ensure we have both amounts calculated
    if (!fromAmount || !toAmount) {
      setSwapError('Please wait for amounts to be calculated.');
      return;
    }

    // Validate that tokens are different
    if (fromToken.address.toLowerCase() === toToken.address.toLowerCase()) {
      setSwapError(`Cannot swap ${fromToken.symbol} for itself. Please select a different token to swap to.`);
      setCurrentSwapStep(SwapStep.ERROR);
      return;
    }

    setSwapError('');
    setSwapSuccessHash(null);
    setCurrentSwapStep(SwapStep.CHECKING_ALLOWANCE);

    try {
      const amountInBigInt = parseUnits(fromAmount, fromToken.decimals);
      
      // Check if the token pair exists in the router (both directions)
      console.log('🔍 Checking if token pair exists in router (both directions)...');
      
      // Import the pair checking function
      const { getPairAddressMetaMask } = await import('@/lib/metamask-liquidity');
      
      // Check both directions: [fromToken, toToken] and [toToken, fromToken]
      const [pairAddressForward, pairAddressReverse] = await Promise.all([
        getPairAddressMetaMask(
          fromToken.address,
          toToken.address,
          HEDERA_ROUTER_ADDRESS,
          'hedera-testnet'
        ),
        getPairAddressMetaMask(
          toToken.address,
          fromToken.address,
          HEDERA_ROUTER_ADDRESS,
          'hedera-testnet'
        )
      ]);
      
      // Determine which direction has liquidity
      const hasForwardLiquidity = pairAddressForward && pairAddressForward !== '0x0000000000000000000000000000000000000000';
      const hasReverseLiquidity = pairAddressReverse && pairAddressReverse !== '0x0000000000000000000000000000000000000000';
      
      if (!hasForwardLiquidity && !hasReverseLiquidity) {
        setSwapError(`No liquidity pool exists for ${fromToken.symbol}/${toToken.symbol} in either direction. You need to add liquidity first before swapping.`);
        setCurrentSwapStep(SwapStep.ERROR);
        return;
      }
      
      // Store the swap direction for later use
      const swapDirection = hasForwardLiquidity ? 'forward' : 'reverse';
      const pairAddress = hasForwardLiquidity ? pairAddressForward : pairAddressReverse;
      
      console.log(`✅ Liquidity pool found (${swapDirection} direction):`, pairAddress);
      
      // Store swap direction in component state for use in executeSwap
      (window as any).swapDirection = swapDirection;
      
      const allowances = await checkTokenAllowancesMetaMask(
        fromToken.address,
        toToken.address, // Not strictly needed for allowance check of fromToken, but function expects it
        HEDERA_ROUTER_ADDRESS as Address,
        userAddress,
        amountInBigInt,
        BigInt(0), // Not strictly needed for allowance check of fromToken
        'hedera-testnet'
      );

      if (allowances.needsApproval) {
        setCurrentSwapStep(SwapStep.APPROVAL_NEEDED);
      } else {
        setCurrentSwapStep(SwapStep.SWAP_READY);
      }
    } catch (err: any) {
      console.error('❌ Swap initiation error:', err);
      setSwapError(err.message || 'Failed to check allowances.');
      setCurrentSwapStep(SwapStep.ERROR);
    }
  };

  const handleApprove = () => {
    if (!fromToken || !userAddress || !fromAmount) return;
    
    // Prevent sending if transaction is already pending
    if (isPending || isConfirming) {
      console.log('⏸️ Transaction already in progress, cannot send approval');
      return;
    }
    
    setCurrentSwapStep(SwapStep.APPROVAL_PENDING);
    const amountInBigInt = parseUnits(fromAmount, fromToken.decimals);
    
    console.log('📤 Sending approval transaction:', {
      token: fromToken.symbol,
      amount: amountInBigInt.toString(),
      spender: HEDERA_ROUTER_ADDRESS,
    });
    
    writeContract({
      address: fromToken.address,
      abi: erc20TokenAbi,
      functionName: 'approve',
      args: [HEDERA_ROUTER_ADDRESS as Address, amountInBigInt],
    });
  };

  const handleExecuteSwap = async () => {
    if (!fromToken || !toToken || !userAddress || !fromAmount || !toAmount) return;
    
    // Prevent sending if transaction is already pending
    if (isPending || isConfirming) {
      console.log('⏸️ Transaction already in progress, cannot send swap');
      return;
    }

    // Add a small delay to ensure nonce is updated after previous transaction
    // This prevents "tx dropped or replaced" errors
    console.log('⏳ Waiting for nonce to update before sending swap...');
    await new Promise(resolve => setTimeout(resolve, 2000)); // 2 second delay
    
    setCurrentSwapStep(SwapStep.SWAP_PENDING);

    try {
      const amountInBigInt = parseUnits(fromAmount, fromToken.decimals);
      
      // Validate amount is not zero
      if (amountInBigInt === 0n) {
        setSwapError('Amount cannot be zero');
        setCurrentSwapStep(SwapStep.ERROR);
        return;
      }

      // Check if swapping same token
      if (fromToken.address.toLowerCase() === toToken.address.toLowerCase()) {
        setSwapError('Cannot swap token for itself');
        setCurrentSwapStep(SwapStep.ERROR);
        return;
      }

      // Determine the correct path based on swap direction
      const swapDirection = (window as any).swapDirection || 'forward';
      const path = swapDirection === 'forward' 
        ? [fromToken.address, toToken.address]
        : [toToken.address, fromToken.address];
      
      const deadline = BigInt(Math.floor(Date.now() / 1000) + 20 * 60); // 20 minutes from now
      const slippage = 2.0; // 2% slippage tolerance

      // Get real expected output using getAmountsOut (accounts for price impact)
      console.log('🔍 Getting real expected output from router...');
      if (!publicClient) {
        setSwapError('Unable to connect to blockchain. Please try again.');
        setCurrentSwapStep(SwapStep.ERROR);
        return;
      }

      const amounts = await publicClient.readContract({
        address: HEDERA_ROUTER_ADDRESS as Address,
        abi: [
          {
            type: 'function',
            name: 'getAmountsOut',
            inputs: [
              { name: 'amountIn', type: 'uint256' },
              { name: 'path', type: 'address[]' },
            ],
            outputs: [{ name: 'amounts', type: 'uint256[]' }],
            stateMutability: 'view',
          },
        ],
        functionName: 'getAmountsOut',
        args: [amountInBigInt, path],
      });

      if (!amounts || amounts.length < 2) {
        setSwapError('Unable to get swap quote. Pool may have insufficient liquidity.');
        setCurrentSwapStep(SwapStep.ERROR);
        return;
      }

      // Get the real expected output (last element in the array)
      const realExpectedOutWei = amounts[amounts.length - 1];
      const realExpectedOut = parseFloat(formatUnits(realExpectedOutWei, toToken.decimals));
      
      console.log('✅ Real expected output:', realExpectedOut, toToken.symbol);
      
      // Calculate minimum output with slippage protection based on REAL expected output
      const slippageBasisPoints = BigInt(Math.floor(slippage * 100)); // Convert to basis points
      const amountOutMin = (realExpectedOutWei * (BigInt(10000) - slippageBasisPoints)) / BigInt(10000);

      // Ensure minimum output is not zero
      if (amountOutMin === 0n) {
        setSwapError('Minimum output amount is too small. Try a larger amount.');
        setCurrentSwapStep(SwapStep.ERROR);
        return;
      }

      const amountOutMinFormatted = parseFloat(formatUnits(amountOutMin, toToken.decimals));
      
      console.log('🔄 Executing swap with parameters:', {
        amountIn: fromAmount + ' ' + fromToken.symbol,
        realExpectedOut: realExpectedOut + ' ' + toToken.symbol,
        amountOutMin: amountOutMinFormatted + ' ' + toToken.symbol,
        slippage: `${slippage}%`,
        path: path,
        to: userAddress,
        deadline: deadline.toString(),
        fromToken: fromToken.symbol,
        toToken: toToken.symbol,
        swapDirection: swapDirection
      });

      console.log('📤 Sending swap transaction...');
      writeContract({
        address: HEDERA_ROUTER_ADDRESS as Address,
        abi: [
          {
            type: 'function',
            name: 'swapExactTokensForTokens',
            inputs: [
              { name: 'amountIn', type: 'uint256' },
              { name: 'amountOutMin', type: 'uint256' },
              { name: 'path', type: 'address[]' },
              { name: 'to', type: 'address' },
              { name: 'deadline', type: 'uint256' },
            ],
            outputs: [{ name: 'amounts', type: 'uint256[]' }],
            stateMutability: 'nonpayable',
          },
          {
            type: 'function',
            name: 'getAmountsOut',
            inputs: [
              { name: 'amountIn', type: 'uint256' },
              { name: 'path', type: 'address[]' },
            ],
            outputs: [{ name: 'amounts', type: 'uint256[]' }],
            stateMutability: 'view',
          },
        ],
        functionName: 'swapExactTokensForTokens',
        args: [amountInBigInt, amountOutMin, path, userAddress, deadline],
        // Add explicit gas parameters
        gas: BigInt(300000), // Set explicit gas limit
      });
    } catch (error: any) {
      console.error('❌ Swap execution error:', {
        message: error.message,
        name: error.name,
        cause: error.cause,
        stack: error.stack,
        fullError: error,
      });
      
      // Handle specific error types
      if (error.message?.includes('CONTRACT_REVERT_EXECUTED') ||
          error.message?.includes('execution reverted')) {
        setSwapError('Transaction reverted - insufficient liquidity or invalid parameters. Try smaller amounts or check if the pool has enough liquidity.');
      } else if (error.message?.includes('insufficient funds')) {
        setSwapError('Insufficient funds for gas fees or token balance.');
      } else if (error.message?.includes('timeout') ||
                 error.message?.includes('CONNECTION_TIMED_OUT')) {
        setSwapError('Network timeout - RPC endpoint is not responding. Please try again.');
      } else if (error.message?.includes('dropped') || error.message?.includes('replaced')) {
        setSwapError('Transaction was dropped or replaced. This may be due to nonce conflicts. Please try again.');
      } else {
        setSwapError(error.message || 'Transaction failed or was dropped. Please try again.');
      }
      
      setCurrentSwapStep(SwapStep.ERROR);
      // Reset the writeContract hook to clear error state
      setTimeout(() => {
        console.log('🔄 Resetting writeContract hook after swap error...');
        reset();
      }, 1000);
    }
  };

  const swapTokens = () => {
    const tempFrom = fromToken;
    const tempTo = toToken;
    const tempFromAmount = fromAmount;
    const tempToAmount = toAmount;
    setFromToken(tempTo);
    setToToken(tempFrom);
    setFromAmount(tempToAmount);
    setToAmount(tempFromAmount);
    setIsCalculatingFrom(false); // Reset calculation direction
    setCurrentSwapStep(SwapStep.INITIAL); // Reset state on token swap
    // Clear swap direction so it gets recalculated
    (window as any).swapDirection = null;
    reset();
  };

  const getButtonText = () => {
    if (!isConnected) return 'Connect Wallet';
    if (!fromToken || !toToken || (!fromAmount && !toAmount)) return 'Enter Amounts';
    
    // Show loading states
    if (currentSwapStep === SwapStep.CHECKING_ALLOWANCE) return 'Checking...';
    if (currentSwapStep === SwapStep.APPROVAL_PENDING) return 'Approving...';
    if (currentSwapStep === SwapStep.SWAP_PENDING) return 'Swapping...';
    if (isPending || isConfirming) return 'Processing...';

    switch (currentSwapStep) {
      case SwapStep.INITIAL:
        return 'Swap';
      case SwapStep.APPROVAL_NEEDED:
        return 'Approve ' + fromToken.symbol;
      case SwapStep.APPROVAL_CONFIRMED:
      case SwapStep.SWAP_READY:
        return 'Swap';
      case SwapStep.SWAP_CONFIRMED:
        return 'Swap Complete!';
      case SwapStep.ERROR:
        return 'Try Again';
      default:
        return 'Swap';
    }
  };

  const isButtonDisabled = () => {
    if (!isConnected) return true;
    if (!fromToken || !toToken || (!fromAmount && !toAmount)) return true;
    // Disable during checking, approving, or swapping
    if (currentSwapStep === SwapStep.CHECKING_ALLOWANCE) return true;
    if (currentSwapStep === SwapStep.APPROVAL_PENDING) return true;
    if (currentSwapStep === SwapStep.SWAP_PENDING) return true;
    if (currentSwapStep === SwapStep.SWAP_CONFIRMED) return true;
    if (isPending || isConfirming) return true;
    return false;
  };

  const handleMainButtonClick = () => {
    if (!isConnected) return;

    switch (currentSwapStep) {
      case SwapStep.INITIAL:
      case SwapStep.CHECKING_ALLOWANCE:
        handleInitiateSwap();
        break;
      case SwapStep.APPROVAL_NEEDED:
        handleApprove();
        break;
      case SwapStep.APPROVAL_CONFIRMED:
      case SwapStep.SWAP_READY:
        handleExecuteSwap();
        break;
      case SwapStep.ERROR:
        setCurrentSwapStep(SwapStep.INITIAL);
        setSwapError('');
        reset();
        break;
      default:
        // Do nothing if pending or confirmed
        break;
    }
  };

  return (
    <div className="w-full max-w-md p-8 space-y-6 bg-transparent dark:bg-neutral-900/60 rounded-lg shadow-none mx-auto">
      <h2 className="text-2xl font-bold text-center text-gray-800 dark:text-gray-100">Swap Tokens</h2>
      
      {!isConnected ? (
        <p className="text-center text-gray-500">Please connect your wallet to swap tokens.</p>
      ) : (
        <div className="space-y-4">
          {/* From Token Input */}
          <div className="p-4 space-y-2 bg-gray-100 dark:bg-neutral-800 rounded-lg">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">From</label>
            <input 
              type="text" 
              value={fromAmount}
              onChange={(e) => {
                setIsCalculatingFrom(false);
                setFromAmount(e.target.value);
              }}
              placeholder="0.0"
              className="w-full px-3 py-2 text-2xl text-gray-900 dark:text-gray-100 bg-transparent border-none rounded-md focus:ring-0"
            />
            {swapConfig && fromToken ? (
              <div className="w-full px-3 py-2 mt-1 text-gray-900 dark:text-gray-100 bg-gray-200 dark:bg-neutral-700 border border-gray-300 dark:border-neutral-600 rounded-md sm:text-sm flex items-center justify-between">
                <span className="font-medium">{fromToken.symbol}</span>
              </div>
            ) : (
              <select 
                onChange={(e) => {
                  const selectedToken = userTokens.find(t => t.address === e.target.value) || null;
                  // Prevent selecting the same token as toToken
                  if (selectedToken && toToken && selectedToken.address.toLowerCase() === toToken.address.toLowerCase()) {
                    setSwapError(`Cannot select ${selectedToken.symbol} for both "From" and "To". Please choose a different token.`);
                    return;
                  }
                  setFromToken(selectedToken);
                  setCurrentSwapStep(SwapStep.INITIAL);
                  setSwapError('');
                  reset();
                }}
                value={fromToken?.address || ''}
                className="w-full px-3 py-2 mt-1 text-gray-900 dark:text-gray-100 bg-white dark:bg-neutral-900 border border-gray-300 dark:border-neutral-700 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              >
                <option value="">Select Token</option>
                {userTokens
                  .filter(token => !toToken || token.address.toLowerCase() !== toToken.address.toLowerCase())
                  .map(token => (
                    <option 
                      key={token.address} 
                      value={token.address}
                    >
                      {token.symbol} (Bal: {formatBalance(token.balance)})
                    </option>
                  ))}
              </select>
            )}
            {fromToken && <p className="text-sm text-gray-500 dark:text-gray-300">Balance: {formatBalance(fromToken.balance)} {fromToken.symbol}</p>}
          </div>

          <div className="flex justify-center -my-4">
            <button onClick={swapTokens} className="p-2 bg-gray-200 rounded-full text-gray-600 hover:bg-gray-300">↓</button>
          </div>

          {/* To Token Input */}
          <div className="p-4 space-y-2 bg-gray-100 dark:bg-neutral-800 rounded-lg">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">To</label>
            <input 
              type="text" 
              value={toAmount}
              onChange={(e) => {
                setIsCalculatingFrom(true);
                setToAmount(e.target.value);
              }}
              placeholder="0.0"
              className="w-full px-3 py-2 text-2xl text-gray-900 dark:text-gray-100 bg-transparent border-none rounded-md focus:ring-0"
            />
            {swapConfig && toToken ? (
              <div className="w-full px-3 py-2 mt-1 text-gray-900 dark:text-gray-100 bg-gray-200 dark:bg-neutral-700 border border-gray-300 dark:border-neutral-600 rounded-md sm:text-sm flex items-center justify-between">
                <span className="font-medium">{toToken.symbol}</span>
              </div>
            ) : (
              <select 
                onChange={(e) => {
                  const selectedToken = userTokens.find(t => t.address === e.target.value) || null;
                  // Prevent selecting the same token as fromToken
                  if (selectedToken && fromToken && selectedToken.address.toLowerCase() === fromToken.address.toLowerCase()) {
                    setSwapError(`Cannot select ${selectedToken.symbol} for both "From" and "To". Please choose a different token.`);
                    return;
                  }
                  setToToken(selectedToken);
                  setCurrentSwapStep(SwapStep.INITIAL);
                  setSwapError('');
                  reset();
                }}
                value={toToken?.address || ''}
                className="w-full px-3 py-2 mt-1 text-gray-900 dark:text-gray-100 bg-white dark:bg-neutral-900 border border-gray-300 dark:border-neutral-700 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              >
                <option value="">Select Token</option>
                {userTokens
                  .filter(token => !fromToken || token.address.toLowerCase() !== fromToken.address.toLowerCase())
                  .map(token => (
                    <option 
                      key={token.address} 
                      value={token.address}
                    >
                      {token.symbol} (Bal: {formatBalance(token.balance)})
                    </option>
                  ))}
              </select>
            )}
            {toToken && <p className="text-sm text-gray-500 dark:text-gray-300">Balance: {formatBalance(toToken.balance)} {toToken.symbol}</p>}
          </div>

          {/* Info about exchange rate */}
          {fromToken && toToken && (fromAmount || toAmount) && !swapError && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg dark:bg-blue-950/20 dark:border-blue-900">
              <p className="text-sm text-blue-700 font-medium dark:text-blue-200">ℹ️ Exchange Rate:</p>
              <div className="mt-1 text-xs text-blue-600 dark:text-blue-300">
                <ul className="list-disc list-inside space-y-1">
                  <li>Amounts are calculated based on the current pool exchange rate</li>
                  <li>You can enter amounts in either field - the other will update automatically</li>
                  <li>Slippage tolerance (2%) is applied to protect against price changes</li>
                  <li>Final amount may vary slightly due to slippage protection</li>
                </ul>
              </div>
            </div>
          )}

          {swapError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg dark:bg-red-950/20 dark:border-red-900">
              <p className="text-sm text-red-600 font-medium dark:text-red-300">Error: {swapError}</p>
            </div>
          )}
          {swapSuccessHash && (
            <div className="mt-4 text-center text-green-600 font-bold">
              <p>Swap successful!</p>
              <a 
                href={`https://hashscan.io/testnet/tx/${swapSuccessHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-500 hover:underline text-sm"
              >
                View Transaction on HashScan
              </a>
            </div>
          )}

          <button 
            onClick={handleMainButtonClick}
            disabled={isButtonDisabled()}
            className="w-full px-4 py-3 font-bold text-white bg-blue-500 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 dark:bg-blue-600 dark:hover:bg-blue-700"
          >
            {getButtonText()}
          </button>

          {/* Transaction Status Dialog */}
          {(isPending || isConfirming) && hash && (
            <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 rounded-lg">
              <div className="flex items-center justify-center mb-3">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 dark:border-blue-400 mr-2"></div>
                <p className="text-lg font-semibold text-blue-700 dark:text-blue-300">
                  {isConfirming ? 'Confirming...' : isPending ? 'Processing...' : currentSwapStep === SwapStep.APPROVAL_PENDING ? 'Approving...' : currentSwapStep === SwapStep.SWAP_PENDING ? 'Swapping...' : 'Processing...'}
                </p>
              </div>
              
              <div className="mt-3 p-3 bg-white dark:bg-neutral-800 rounded-md">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Transaction Hash:</p>
                <div className="flex items-center gap-2">
                  <code className="text-xs text-gray-700 dark:text-gray-300 font-mono break-all flex-1">
                    {hash}
                  </code>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(hash);
                      setCopiedHash(hash);
                      setTimeout(() => setCopiedHash(null), 2000);
                    }}
                    className="px-2 py-1 text-xs bg-gray-200 dark:bg-neutral-700 hover:bg-gray-300 dark:hover:bg-neutral-600 rounded text-gray-700 dark:text-gray-300 transition-colors"
                  >
                    {copiedHash === hash ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-3">
                <div className="w-full bg-gray-200 dark:bg-neutral-700 rounded-full h-2">
                  <div 
                    className="bg-blue-600 dark:bg-blue-400 h-2 rounded-full transition-all duration-300"
                    style={{ width: isConfirming ? '80%' : '40%' }}
                  ></div>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 text-center">
                  {isConfirming ? 'Confirming on blockchain...' : 'Transaction submitted...'}
                </p>
              </div>

              <a
                href={`https://hashscan.io/testnet/tx/${hash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 block text-center text-sm text-blue-600 dark:text-blue-400 hover:underline"
              >
                View on HashScan →
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
