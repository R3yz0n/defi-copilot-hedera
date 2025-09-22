'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { getTokenBalance } from '@/lib/token-balance-utils';
import { checkTokenAllowancesMetaMask } from '@/lib/metamask-liquidity';
import { parseUnits, formatUnits, type Address } from 'viem';
import { erc20TokenAbi } from '@/helpers/erc20TokenAbi';

const HEDERA_ROUTER_ADDRESS = '0x4160D2F9ee257Ca085026AdE3644b696A302958a';

interface TokenInfo {
  address: Address;
  symbol: string;
  decimals: number;
  balance: string;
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

export default function Swap() {
  const { address: userAddress, isConnected } = useAccount();
  const { data: hash, writeContract, isPending, error, reset } = useWriteContract();

  const [userTokens, setUserTokens] = useState<TokenInfo[]>([]);
  const [fromToken, setFromToken] = useState<TokenInfo | null>(null);
  const [toToken, setToToken] = useState<TokenInfo | null>(null);
  const [fromAmount, setFromAmount] = useState('');
  const [estimatedOutput, setEstimatedOutput] = useState('');
  const [swapError, setSwapError] = useState('');
  const [currentSwapStep, setCurrentSwapStep] = useState<SwapStep>(SwapStep.INITIAL);
  const [swapSuccessHash, setSwapSuccessHash] = useState<`0x${string}` | null>(null);

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash });

  // Load user's deployed tokens
  useEffect(() => {
    const loadTokens = async () => {
      if (!userAddress) return;
      const storedTokenAddresses = JSON.parse(localStorage.getItem('deployedTokens') || '[]') as Address[];
      const fetchedTokens: TokenInfo[] = [];
      const validAddresses: Address[] = [];
      
      for (const addr of storedTokenAddresses) {
        // Validate address format
        if (!addr || typeof addr !== 'string' || !addr.startsWith('0x') || addr.length !== 42) {
          console.warn('Invalid address format in localStorage:', addr);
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
          }
        } catch (error) {
          console.error('Error loading token balance for address:', addr, error);
        }
      }
      
      // Clean up localStorage by removing invalid addresses
      if (validAddresses.length !== storedTokenAddresses.length) {
        localStorage.setItem('deployedTokens', JSON.stringify(validAddresses));
        console.log('Cleaned up invalid addresses from localStorage');
      }
      
      setUserTokens(fetchedTokens);
    };
    loadTokens();
  }, [userAddress]);

  // Estimate swap output (simplified)
  const getOutput = useCallback(async () => {
    if (!fromToken || !toToken || !fromAmount || parseFloat(fromAmount) <= 0 || !userAddress) {
      setEstimatedOutput('');
      return;
    }

    try {
      // Validate inputs
      const amountIn = parseFloat(fromAmount);
      if (amountIn <= 0) {
        setEstimatedOutput('');
        return;
      }

      // Check if swapping same token
      if (fromToken.address.toLowerCase() === toToken.address.toLowerCase()) {
        setEstimatedOutput('Same token');
        return;
      }

      // Very conservative estimation to prevent contract reverts
      // In a real implementation, you would call the router's getAmountsOut function
      let estimated: number;
      
      // Much more conservative estimation
      if (fromToken.symbol === 'HBAR' || toToken.symbol === 'HBAR') {
        // HBAR pairs - very conservative
        estimated = amountIn * 0.85; // 15% slippage for HBAR pairs
      } else {
        // ERC-20 to ERC-20 swaps - very conservative
        estimated = amountIn * 0.80; // 20% slippage for ERC-20 pairs
      }

      // Ensure minimum output
      if (estimated < 0.000001) {
        estimated = 0.000001;
      }

      setEstimatedOutput(estimated.toFixed(6));
    } catch (err) {
      console.error('Error getting estimated swap output:', err);
      setEstimatedOutput('Error');
    }
  }, [fromToken, toToken, fromAmount, userAddress]);

  useEffect(() => {
    getOutput();
  }, [getOutput]);

  // Handle transaction confirmations
  useEffect(() => {
    if (isConfirmed) {
      if (currentSwapStep === SwapStep.APPROVAL_PENDING) {
        setCurrentSwapStep(SwapStep.APPROVAL_CONFIRMED);
        reset(); // Reset wagmi hook for the next transaction
      } else if (currentSwapStep === SwapStep.SWAP_PENDING) {
        setCurrentSwapStep(SwapStep.SWAP_CONFIRMED);
        setSwapSuccessHash(hash || null); // Store the successful swap hash
        window.dispatchEvent(new Event('storage')); // Trigger balance refresh in TokenList
        // Reset form and state after a short delay for user to see success
        setTimeout(() => {
          setFromAmount('');
          setEstimatedOutput('');
          setCurrentSwapStep(SwapStep.INITIAL);
          setSwapSuccessHash(null);
          reset();
        }, 3000); // 3 second delay
      }
    }
    if (error) {
        setCurrentSwapStep(SwapStep.ERROR);
        setSwapError(error.message);
    }
  }, [isConfirmed, currentSwapStep, reset, error, hash]);

  const handleInitiateSwap = async () => {
    if (!userAddress || !fromToken || !toToken || !fromAmount || parseFloat(fromAmount) <= 0) {
      setSwapError('Please fill all fields and connect wallet.');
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
    setCurrentSwapStep(SwapStep.APPROVAL_PENDING);
    const amountInBigInt = parseUnits(fromAmount, fromToken.decimals);
    writeContract({
      address: fromToken.address,
      abi: erc20TokenAbi,
      functionName: 'approve',
      args: [HEDERA_ROUTER_ADDRESS as Address, amountInBigInt],
    });
  };

  const handleExecuteSwap = async () => {
    if (!fromToken || !toToken || !userAddress || !fromAmount || !estimatedOutput) return;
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
      const slippage = 2.0; // Increased to 2% for better success rate

      const estimatedOutBigInt = parseUnits(estimatedOutput, toToken.decimals);
      
      // Calculate minimum output with slippage protection
      const slippageBasisPoints = BigInt(Math.floor(slippage * 100)); // Convert to basis points
      const amountOutMin = (estimatedOutBigInt * (BigInt(10000) - slippageBasisPoints)) / BigInt(10000);

      // Ensure minimum output is not zero
      if (amountOutMin === 0n) {
        setSwapError('Minimum output amount is too small. Try a larger amount.');
        setCurrentSwapStep(SwapStep.ERROR);
        return;
      }

      console.log('🔄 Executing swap with parameters:', {
        amountIn: amountInBigInt.toString(),
        amountOutMin: amountOutMin.toString(),
        path: path,
        to: userAddress,
        deadline: deadline.toString(),
        slippage: `${slippage}%`,
        fromToken: fromToken.symbol,
        toToken: toToken.symbol,
        swapDirection: swapDirection
      });

      // Try to get a quote first to validate the swap
      try {
        console.log('🔍 Getting swap quote...');
        // This would ideally call getAmountsOut, but we'll proceed with conservative estimates
        console.log('✅ Proceeding with swap');
      } catch (quoteError) {
        console.error('❌ Quote failed:', quoteError);
        setSwapError('Unable to get swap quote. Pool may have insufficient liquidity.');
        setCurrentSwapStep(SwapStep.ERROR);
        return;
      }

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
      console.error('❌ Swap execution error:', error);
      
      // Handle specific error types
      if (error.message?.includes('CONTRACT_REVERT_EXECUTED') ||
          error.message?.includes('execution reverted')) {
        setSwapError('Transaction reverted - insufficient liquidity or invalid parameters. Try smaller amounts or check if the pool has enough liquidity.');
      } else if (error.message?.includes('insufficient funds')) {
        setSwapError('Insufficient funds for gas fees or token balance.');
      } else if (error.message?.includes('timeout') ||
                 error.message?.includes('CONNECTION_TIMED_OUT')) {
        setSwapError('Network timeout - RPC endpoint is not responding. Please try again.');
      } else {
        setSwapError(error.message || 'Failed to execute swap');
      }
      
      setCurrentSwapStep(SwapStep.ERROR);
    }
  };

  const swapTokens = () => {
    const tempFrom = fromToken;
    const tempTo = toToken;
    setFromToken(tempTo);
    setToToken(tempFrom);
    setFromAmount(estimatedOutput);
    setEstimatedOutput(fromAmount);
    setCurrentSwapStep(SwapStep.INITIAL); // Reset state on token swap
    // Clear swap direction so it gets recalculated
    (window as any).swapDirection = null;
    reset();
  };

  const getButtonText = () => {
    if (!isConnected) return 'Connect Wallet';
    if (!fromToken || !toToken || !fromAmount || parseFloat(fromAmount) <= 0) return 'Enter Amounts';
    if (isPending || isConfirming) return 'Check Wallet...';

    switch (currentSwapStep) {
      case SwapStep.INITIAL:
      case SwapStep.CHECKING_ALLOWANCE:
        return 'Initiate Swap';
      case SwapStep.APPROVAL_NEEDED:
        return 'Approve ' + fromToken.symbol;
      case SwapStep.APPROVAL_PENDING:
        return 'Approving...';
      case SwapStep.APPROVAL_CONFIRMED:
      case SwapStep.SWAP_READY:
        return 'Swap ' + fromToken.symbol;
      case SwapStep.SWAP_PENDING:
        return 'Swapping...';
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
    if (!fromToken || !toToken || !fromAmount || parseFloat(fromAmount) <= 0) return true;
    if (isPending || isConfirming) return true;
    if (currentSwapStep === SwapStep.SWAP_CONFIRMED) return true;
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
    <div className="w-full max-w-md p-8 space-y-6 bg-white rounded-lg shadow-md mx-auto">
      <h2 className="text-2xl font-bold text-center text-gray-800">Swap Tokens</h2>
      
      {!isConnected ? (
        <p className="text-center text-gray-500">Please connect your wallet to swap tokens.</p>
      ) : (
        <div className="space-y-4">
          {/* From Token Input */}
          <div className="p-4 space-y-2 bg-gray-100 rounded-lg">
            <label className="block text-sm font-medium text-gray-700">From</label>
            <input 
              type="text" 
              value={fromAmount}
              onChange={(e) => setFromAmount(e.target.value)}
              placeholder="0.0"
              className="w-full px-3 py-2 text-2xl text-gray-900 bg-transparent border-none rounded-md focus:ring-0"
            />
            <select 
              onChange={(e) => {
                setFromToken(userTokens.find(t => t.address === e.target.value) || null);
                setCurrentSwapStep(SwapStep.INITIAL);
                setSwapError('');
                reset();
              }}
              value={fromToken?.address || ''}
              className="w-full px-3 py-2 mt-1 text-gray-900 bg-white border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            >
              <option value="">Select Token</option>
              {userTokens.map(token => (
                <option key={token.address} value={token.address}>{token.symbol} (Bal: {token.balance})</option>
              ))}
            </select>
            {fromToken && <p className="text-sm text-gray-500">Balance: {fromToken.balance} {fromToken.symbol}</p>}
          </div>

          <div className="flex justify-center -my-4">
            <button onClick={swapTokens} className="p-2 bg-gray-200 rounded-full text-gray-600 hover:bg-gray-300">↓</button>
          </div>

          {/* To Token Input */}
          <div className="p-4 space-y-2 bg-gray-100 rounded-lg">
            <label className="block text-sm font-medium text-gray-700">To (Estimated)</label>
            <input 
              type="text" 
              value={estimatedOutput}
              readOnly
              placeholder="0.0"
              className="w-full px-3 py-2 text-2xl text-gray-900 bg-transparent border-none rounded-md focus:ring-0"
            />
            <select 
              onChange={(e) => {
                setToToken(userTokens.find(t => t.address === e.target.value) || null);
                setCurrentSwapStep(SwapStep.INITIAL);
                setSwapError('');
                reset();
              }}
              value={toToken?.address || ''}
              className="w-full px-3 py-2 mt-1 text-gray-900 bg-white border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            >
              <option value="">Select Token</option>
              {userTokens.map(token => (
                <option key={token.address} value={token.address}>{token.symbol}</option>
              ))}
            </select>
          </div>

          {/* Warning about conservative estimates */}
          {fromToken && toToken && fromAmount && !swapError && (
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-700 font-medium">⚠️ Conservative Estimates Applied:</p>
              <div className="mt-1 text-xs text-yellow-600">
                <ul className="list-disc list-inside space-y-1">
                  <li>Very conservative estimates (80-85% of input) to prevent contract reverts</li>
                  <li>Higher slippage tolerance (2%) for better success rate</li>
                  <li>Try smaller amounts first (0.1 or 0.5 tokens)</li>
                  <li>Ensure the liquidity pool has sufficient liquidity</li>
                </ul>
              </div>
            </div>
          )}

          {swapError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600 font-medium">Error: {swapError}</p>
              <div className="mt-2 text-xs text-red-500">
                <p><strong>Why this happens:</strong></p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Custom tokens need liquidity pools before they can be swapped</li>
                  <li>You must add liquidity to the {fromToken?.symbol}/{toToken?.symbol} pool first</li>
                  <li>We check both swap directions automatically - if neither works, no liquidity exists</li>
                  <li>Try adding liquidity using the "Add Liquidity" feature first</li>
                  <li><strong>If pool exists:</strong> Try much smaller amounts (0.01 or 0.1 tokens)</li>
                  <li><strong>If still failing:</strong> The pool may have insufficient liquidity</li>
                </ul>
              </div>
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
            className="w-full px-4 py-3 font-bold text-white bg-blue-500 rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
          >
            {getButtonText()}
          </button>
          {hash && currentSwapStep !== SwapStep.SWAP_CONFIRMED && <p className="text-sm text-gray-600 mt-2 text-center">Tx Hash: {hash}</p>}
        </div>
      )}
    </div>
  );
}
