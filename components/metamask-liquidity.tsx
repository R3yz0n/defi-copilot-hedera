'use client';

import React, { useState, useRef } from 'react';
import {
  useAccount,
  useWriteContract,
  useWaitForTransactionReceipt,
} from 'wagmi';
import { checkTokenApproval, getPairAddressMetaMask } from '@/lib/metamask-liquidity';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, AlertCircle, Loader2, ExternalLink, RefreshCw } from 'lucide-react';

interface MetaMaskLiquidityProps {
  instructions: Array<{
    step: number;
    title: string;
    description: string;
    contractAddress: string;
    functionName: string;
    args: string[];
    amount: string;
    status?: 'pending' | 'ready' | 'completed';
    currentAllowance?: string;
  }>;
  liquidityData: any;
  canAddLiquidity?: boolean;
  approvalStatus?: {
    tokenA: {
      hasApproval: boolean;
      currentAllowance: string;
      requiredAmount: string;
      formattedAllowance?: string;
      isInfinite?: boolean;
      symbol?: string;
    };
    tokenB: {
      hasApproval: boolean;
      currentAllowance: string;
      requiredAmount: string;
      formattedAllowance?: string;
      isInfinite?: boolean;
      symbol?: string;
    };
  };
  onComplete?: (result: any) => void;
}

export function MetaMaskLiquidity({
  instructions,
  liquidityData,
  canAddLiquidity = false,
  approvalStatus,
  onComplete,
}: MetaMaskLiquidityProps) {
  // Debug logging
  React.useEffect(() => {
    console.log('MetaMaskLiquidity props:', {
      canAddLiquidity,
      approvalStatus,
      instructionsLength: instructions.length,
    });

    if (approvalStatus) {
      console.log('Approval Status Details:', {
        tokenA: {
          hasApproval: approvalStatus.tokenA.hasApproval,
          currentAllowance: approvalStatus.tokenA.currentAllowance,
          formattedAllowance: approvalStatus.tokenA.formattedAllowance,
          isInfinite: approvalStatus.tokenA.isInfinite,
        },
        tokenB: {
          hasApproval: approvalStatus.tokenB.hasApproval,
          currentAllowance: approvalStatus.tokenB.currentAllowance,
          formattedAllowance: approvalStatus.tokenB.formattedAllowance,
          isInfinite: approvalStatus.tokenB.isInfinite,
        },
      });
    }
  }, [canAddLiquidity, approvalStatus, instructions.length]);

  // Format initial approval status when props change
  React.useEffect(() => {
    if (approvalStatus) {
      // Format required amounts for initial display
      const formatInitialApprovalStatus = async () => {
        try {
          const { formatAllowance } = await import('@/lib/metamask-liquidity');
          
          // Get decimals from approvalStatus (added by the tool) or default to 18
          const tokenADecimals = (approvalStatus.tokenA as any).decimals || 18;
          const tokenBDecimals = (approvalStatus.tokenB as any).decimals || 18;
          
          // Format required amounts
          const tokenARequiredFormatted = formatAllowance({
            allowance: approvalStatus.tokenA.requiredAmount,
            decimals: tokenADecimals,
            symbol: approvalStatus.tokenA.symbol || 'Token A',
          });
          
          const tokenBRequiredFormatted = formatAllowance({
            allowance: approvalStatus.tokenB.requiredAmount,
            decimals: tokenBDecimals,
            symbol: approvalStatus.tokenB.symbol || 'Token B',
          });
          
          // Update state with formatted values
          setCurrentApprovalStatus({
            ...approvalStatus,
            tokenA: {
              ...approvalStatus.tokenA,
              formattedRequiredAmount: tokenARequiredFormatted,
            },
            tokenB: {
              ...approvalStatus.tokenB,
              formattedRequiredAmount: tokenBRequiredFormatted,
            },
          } as any);
        } catch (error) {
          console.error('Error formatting initial approval status:', error);
          // Fallback to unformatted if formatting fails
          setCurrentApprovalStatus(approvalStatus);
        }
      };
      
      formatInitialApprovalStatus();
    } else {
      setCurrentApprovalStatus(approvalStatus);
    }
    setCurrentCanAddLiquidity(canAddLiquidity);
  }, [approvalStatus, canAddLiquidity]);
  const { address, isConnected } = useAccount();
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [transactionHashes, setTransactionHashes] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const processedHashesRef = useRef<Set<string>>(new Set());
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  // Local approval status state
  const [currentApprovalStatus, setCurrentApprovalStatus] =
    useState(approvalStatus);
  const [currentCanAddLiquidity, setCurrentCanAddLiquidity] =
    useState(canAddLiquidity);

  const {
    writeContract,
    data: hash,
    isPending,
    error: writeError,
    reset: resetWriteContract,
  } = useWriteContract();

  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({
      hash,
    });

  // Function to refresh approval status
  const refreshApprovalStatus = async () => {
    if (!approvalStatus || !address) return;

    try {
      const chainId = 296; // Hedera Testnet
      const routerAddress = '0x4160D2F9ee257Ca085026AdE3644b696A302958a';

      // Get token addresses from approval steps in instructions
      const tokenAStep = instructions.find(
        (step) => step.functionName === 'approve' && step.title.includes('Token A'),
      );
      const tokenBStep = instructions.find(
        (step) => step.functionName === 'approve' && step.title.includes('Token B'),
      );

      // Fallback: Get token addresses from addLiquidity step if approval steps don't exist
      const addLiquidityStep = instructions.find(
        (step) => step.functionName === 'addLiquidity',
      );

      let tokenAAddress = tokenAStep?.contractAddress || '';
      let tokenBAddress = tokenBStep?.contractAddress || '';

      // If we couldn't find from approval steps, try addLiquidity step args
      if (!tokenAAddress && addLiquidityStep?.args?.[0]) {
        tokenAAddress = addLiquidityStep.args[0] as string;
      }
      if (!tokenBAddress && addLiquidityStep?.args?.[1]) {
        tokenBAddress = addLiquidityStep.args[1] as string;
      }

      if (!tokenAAddress || !tokenBAddress) {
        console.warn('❌ Could not find token addresses in instructions:', {
          tokenAStep: tokenAStep?.contractAddress,
          tokenBStep: tokenBStep?.contractAddress,
          addLiquidityStep: addLiquidityStep?.args,
          instructions: instructions.map((s) => ({
            title: s.title,
            functionName: s.functionName,
            contractAddress: s.contractAddress,
          })),
        });
        return;
      }

      console.log('🔍 Refreshing approval status with addresses:', {
        tokenAAddress,
        tokenBAddress,
        ownerAddress: address,
      });

      // Import formatAllowance and checkInfiniteApproval
      const { formatAllowance, checkInfiniteApproval } = await import(
        '@/lib/metamask-liquidity'
      );

      // Check both token approvals
      const [tokenAApproval, tokenBApproval, tokenAInfinite, tokenBInfinite] =
        await Promise.all([
          checkTokenApproval({
            tokenAddress: tokenAAddress,
            ownerAddress: address,
            spenderAddress: routerAddress,
            requiredAmount: approvalStatus.tokenA.requiredAmount,
            chainId,
          }),
          checkTokenApproval({
            tokenAddress: tokenBAddress,
            ownerAddress: address,
            spenderAddress: routerAddress,
            requiredAmount: approvalStatus.tokenB.requiredAmount,
            chainId,
          }),
          checkInfiniteApproval({
            tokenAddress: tokenAAddress,
            ownerAddress: address,
            spenderAddress: routerAddress,
            chainId,
          }),
          checkInfiniteApproval({
            tokenAddress: tokenBAddress,
            ownerAddress: address,
            spenderAddress: routerAddress,
            chainId,
          }),
        ]);

      // Get token decimals from approvalStatus (added by the tool) or default to 18
      const tokenADecimals = (approvalStatus.tokenA as any).decimals || 18;
      const tokenBDecimals = (approvalStatus.tokenB as any).decimals || 18;

      // Format allowances for display
      const tokenAFormatted = formatAllowance({
        allowance: tokenAApproval.currentAllowance,
        decimals: tokenADecimals,
        symbol: approvalStatus.tokenA.symbol || 'Token A',
      });

      const tokenBFormatted = formatAllowance({
        allowance: tokenBApproval.currentAllowance,
        decimals: tokenBDecimals,
        symbol: approvalStatus.tokenB.symbol || 'Token B',
      });

      // Format required amounts for display
      const tokenARequiredFormatted = formatAllowance({
        allowance: approvalStatus.tokenA.requiredAmount,
        decimals: tokenADecimals,
        symbol: approvalStatus.tokenA.symbol || 'Token A',
      });

      const tokenBRequiredFormatted = formatAllowance({
        allowance: approvalStatus.tokenB.requiredAmount,
        decimals: tokenBDecimals,
        symbol: approvalStatus.tokenB.symbol || 'Token B',
      });

      // Update local state with formatted values
      const newApprovalStatus = {
        tokenA: {
          hasApproval: tokenAApproval.hasApproval,
          currentAllowance: tokenAApproval.currentAllowance,
          formattedAllowance: tokenAFormatted,
          requiredAmount: approvalStatus.tokenA.requiredAmount,
          formattedRequiredAmount: tokenARequiredFormatted,
          isInfinite: tokenAInfinite,
          symbol: approvalStatus.tokenA.symbol,
        },
        tokenB: {
          hasApproval: tokenBApproval.hasApproval,
          currentAllowance: tokenBApproval.currentAllowance,
          formattedAllowance: tokenBFormatted,
          requiredAmount: approvalStatus.tokenB.requiredAmount,
          formattedRequiredAmount: tokenBRequiredFormatted,
          isInfinite: tokenBInfinite,
          symbol: approvalStatus.tokenB.symbol,
        },
      };

      console.log('✅ Approval status refreshed - updating state:', {
        tokenA: {
          address: tokenAAddress,
          hasApproval: tokenAApproval.hasApproval,
          currentAllowance: tokenAApproval.currentAllowance,
          formatted: tokenAFormatted,
          isInfinite: tokenAInfinite,
        },
        tokenB: {
          address: tokenBAddress,
          hasApproval: tokenBApproval.hasApproval,
          currentAllowance: tokenBApproval.currentAllowance,
          formatted: tokenBFormatted,
          isInfinite: tokenBInfinite,
        },
        canAddLiquidity:
          tokenAApproval.hasApproval && tokenBApproval.hasApproval,
        newApprovalStatus,
      });

      setCurrentApprovalStatus(newApprovalStatus);
      setCurrentCanAddLiquidity(
        tokenAApproval.hasApproval && tokenBApproval.hasApproval,
      );

      console.log('✅ State updated successfully');
    } catch (error) {
      console.error('❌ Error refreshing approval status:', error);
    }
  };

  const handleExecuteStep = async (stepIndex: number) => {
    if (!isConnected || !address) {
      setError('Please connect your MetaMask wallet first');
      return;
    }

    // Prevent sending if there's already a pending transaction
    if (isPending || isConfirming) {
      console.log('⏸️ Transaction already in progress, cannot send another');
      setError('Please wait for the current transaction to complete');
      return;
    }

    // Reset any previous error state
    resetWriteContract();
    
    setIsProcessing(true);
    setError(null);

    try {
      const step = instructions[stepIndex];

      // Prepare contract call based on step type
      let contractCall: any;
      if (step.functionName === 'approve') {
        contractCall = {
          address: step.contractAddress as `0x${string}`,
          abi: [
            {
              type: 'function',
              name: 'approve',
              inputs: [
                { name: 'spender', type: 'address' },
                { name: 'value', type: 'uint256' },
              ],
              outputs: [{ name: '', type: 'bool' }],
              stateMutability: 'nonpayable',
            },
          ],
          functionName: 'approve',
          args: [step.args[0] as `0x${string}`, BigInt(step.args[1])],
        };
      } else if (step.functionName === 'addLiquidity') {
        contractCall = {
          address: step.contractAddress as `0x${string}`,
          abi: [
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
          ],
          functionName: 'addLiquidity',
          args: [
            step.args[0] as `0x${string}`,
            step.args[1] as `0x${string}`,
            BigInt(step.args[2]),
            BigInt(step.args[3]),
            BigInt(step.args[4]),
            BigInt(step.args[5]),
            step.args[6] as `0x${string}`,
            BigInt(step.args[7]),
          ],
        };
      }

      if (contractCall) {
        console.log('📤 Sending transaction:', {
          step: stepIndex,
          functionName: step.functionName,
          contractAddress: step.contractAddress,
          args: step.args,
        });
        writeContract(contractCall);
      } else {
        throw new Error('No contract call prepared');
      }
    } catch (err: any) {
      console.error('❌ Error in handleExecuteStep:', err);
      setError(err.message || 'Failed to execute transaction');
      setIsProcessing(false);
      resetWriteContract();
    }
  };

  // Log when transaction hash is received
  React.useEffect(() => {
    if (hash) {
      console.log('📝 Transaction hash received:', hash);
    }
  }, [hash]);

  // Handle transaction completion
  React.useEffect(() => {
    if (isConfirmed && hash && !processedHashesRef.current.has(hash)) {
      // Mark this hash as processed to prevent duplicate processing
      processedHashesRef.current.add(hash);

      console.log('✅ Transaction confirmed:', hash);
      setTransactionHashes((prev) => [...prev, hash]);
      setCompletedSteps((prevSteps) => [...prevSteps, currentStep]);

      // Reset writeContract hook after transaction completes
      // This clears any pending state and allows the next transaction to use fresh nonce
      setTimeout(() => {
        console.log('🔄 Resetting writeContract hook after transaction completion...');
        resetWriteContract();
      }, 1000); // Small delay to ensure everything is processed

      // Check if this was an approval transaction and refresh approval status
      const currentStepData = instructions[currentStep];
      if (currentStepData && currentStepData.functionName === 'approve') {
        console.log('✅ Approval transaction confirmed, refreshing status...');
        // Immediate refresh attempt
        refreshApprovalStatus();
        // Add delay to ensure the transaction is fully processed on-chain
        // Retry a few times in case the first check is too early
        setTimeout(() => {
          console.log('🔄 First retry: Refreshing approval status...');
          refreshApprovalStatus();
        }, 3000);
        // Retry after 5 seconds in case the first refresh was too early
        setTimeout(() => {
          console.log('🔄 Second retry: Refreshing approval status...');
          refreshApprovalStatus();
        }, 5000);
        // Final retry after 8 seconds
        setTimeout(() => {
          console.log('🔄 Final retry: Refreshing approval status...');
          refreshApprovalStatus();
        }, 8000);
        
        // Move to next step if there are more steps
        // Add delay to ensure writeContract hook is reset before next transaction
        if (currentStep < instructions.length - 1) {
          setTimeout(() => {
            console.log('➡️ Moving to next step after reset...');
            setCurrentStep((prevStep) => prevStep + 1);
          }, 2000); // 2 second delay to ensure reset completes
        }
      } else if (currentStepData && currentStepData.functionName === 'addLiquidity') {
        // Only show success when addLiquidity transaction is confirmed
        setTransactionHashes((currentHashes) => {
          // Do not append the last hash again; it was already added above
          const finalHashes = currentHashes;
          
          // Calculate and save LP token address to localStorage for swap component access
          (async () => {
            try {
              // Extract token addresses from the addLiquidity step
              const addLiquidityStep = instructions.find(step => step.functionName === 'addLiquidity');
              if (addLiquidityStep && addLiquidityStep.args.length >= 2) {
                const tokenAAddress = addLiquidityStep.args[0];
                const tokenBAddress = addLiquidityStep.args[1];
                const routerAddress = addLiquidityStep.contractAddress;
                
                // Calculate pair address (LP token address)
                const pairAddress = await getPairAddressMetaMask(
                  tokenAAddress,
                  tokenBAddress,
                  routerAddress,
                  'hedera-testnet'
                );
                
                if (pairAddress) {
                  const existingTokens = JSON.parse(localStorage.getItem('deployedTokens') || '[]');
                  
                  // Validate address format before storing
                  if (pairAddress &&
                      typeof pairAddress === 'string' &&
                      pairAddress.startsWith('0x') &&
                      pairAddress.length === 42 &&
                      !existingTokens.includes(pairAddress)) {
                    existingTokens.push(pairAddress);
                    localStorage.setItem('deployedTokens', JSON.stringify(existingTokens));
                    console.log('LP token address (pair) saved to localStorage:', pairAddress);
                  } else {
                    console.warn('Invalid LP token address format:', pairAddress);
                  }
                } else {
                  console.warn('Could not calculate pair address for LP token');
                }
              }
            } catch (error) {
              console.error('Error calculating LP token address:', error);
            }
          })();
          
          onComplete?.({
            success: true,
            transactionHashes: finalHashes,
            message: 'Liquidity added successfully!',
          });
          return finalHashes;
        });
      } else {
        // For any other step types, just move to next step
        // Add delay to ensure writeContract hook is reset before next transaction
        if (currentStep < instructions.length - 1) {
          setTimeout(() => {
            console.log('➡️ Moving to next step after reset...');
            setCurrentStep((prevStep) => prevStep + 1);
          }, 2000); // 2 second delay to ensure reset completes
        }
      }

      setIsProcessing(false);
    }
  }, [
    isConfirmed,
    hash,
    currentStep,
    instructions.length,
    onComplete,
    instructions,
    refreshApprovalStatus,
    resetWriteContract,
  ]);

  // Cleanup effect
  React.useEffect(() => {
    return () => {
      processedHashesRef.current.clear();
    };
  }, []);

  // Handle write errors with detailed logging
  React.useEffect(() => {
    if (writeError) {
      console.error('❌ Write Contract Error:', {
        message: writeError.message,
        name: writeError.name,
        cause: writeError.cause,
        stack: writeError.stack,
        fullError: writeError,
      });
      setError(writeError.message || 'Transaction failed');
      setIsProcessing(false);
      // Reset the writeContract hook to clear the error state
      resetWriteContract();
    }
  }, [writeError, resetWriteContract]);

  if (!isConnected) {
    return (
      <Card className="w-full border-yellow-200 bg-yellow-50">
        <CardContent className="p-6 text-center">
          <AlertCircle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-yellow-800 mb-2">
            MetaMask Required
          </h3>
          <p className="text-yellow-700">
            Please connect your MetaMask wallet to add liquidity.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full dark:bg-neutral-950/30">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <span>🚀 MetaMask Liquidity Addition</span>
          <Badge variant="outline">
            Step {currentStep + 1} of {instructions.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Approval Status Summary */}
        {currentApprovalStatus && (
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg dark:bg-blue-950/20 dark:border-blue-900">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold text-blue-800 dark:text-blue-200">
                Approval Status
              </h4>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  console.log('🔄 Manual refresh triggered');
                  refreshApprovalStatus();
                }}
                className="h-7 px-2 text-xs"
              >
                <RefreshCw className="h-3 w-3 mr-1" />
                Refresh
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  {currentApprovalStatus.tokenA.hasApproval ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-red-500" />
                  )}
                  <span className="text-sm font-medium">
                    {currentApprovalStatus.tokenA.symbol || 'Token A'}
                  </span>
                  {currentApprovalStatus.tokenA.isInfinite && (
                    <Badge variant="default" className="text-xs">
                      ♾️
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300">
                  Current:{' '}
                  {currentApprovalStatus.tokenA.formattedAllowance ||
                    currentApprovalStatus.tokenA.currentAllowance}
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-300">
                  Required:{' '}
                  {(currentApprovalStatus.tokenA as any).formattedRequiredAmount ||
                    currentApprovalStatus.tokenA.requiredAmount}
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  {currentApprovalStatus.tokenB.hasApproval ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-red-500" />
                  )}
                  <span className="text-sm font-medium">
                    {currentApprovalStatus.tokenB.symbol || 'Token B'}
                  </span>
                  {currentApprovalStatus.tokenB.isInfinite && (
                    <Badge variant="default" className="text-xs">
                      ♾️
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300">
                  Current:{' '}
                  {currentApprovalStatus.tokenB.formattedAllowance ||
                    currentApprovalStatus.tokenB.currentAllowance}
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-300">
                  Required:{' '}
                  {(currentApprovalStatus.tokenB as any).formattedRequiredAmount ||
                    currentApprovalStatus.tokenB.requiredAmount}
                </p>
              </div>
            </div>
            {currentCanAddLiquidity ? (
              <div className="mt-3 p-2 bg-green-100 border border-green-300 rounded dark:bg-green-950/20 dark:border-green-900">
                <p className="text-sm text-green-800 font-medium dark:text-green-200">
                  ✅ Both tokens approved! Ready to add liquidity.
                </p>
              </div>
            ) : (
              <div className="mt-3 p-2 bg-yellow-100 border border-yellow-300 rounded dark:bg-yellow-950/20 dark:border-yellow-900">
                <p className="text-sm text-yellow-800 font-medium dark:text-yellow-200">
                  ⚠️ Complete token approvals first before adding liquidity.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Progress Steps */}
        <div className="space-y-4">
          {instructions.map((step, index) => (
            <div
              key={`${step.step}-${step.contractAddress}`}
              className={`p-4 rounded-lg border ${
                index === currentStep
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/20'
                  : completedSteps.includes(index)
                    ? 'border-green-500 bg-green-50 dark:bg-green-950/20'
                    : 'border-gray-200 bg-gray-50 dark:bg-neutral-900/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      completedSteps.includes(index)
                        ? 'bg-green-500 text-white'
                        : index === currentStep
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-300 text-gray-600'
                    }`}
                  >
                    {completedSteps.includes(index) ? (
                      <CheckCircle className="h-5 w-5" />
                    ) : (
                      <span className="text-sm font-semibold">{step.step}</span>
                    )}
                  </div>
                  <div>
                    <h4 className="font-semibold">{step.title}</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-300">{step.description}</p>
                    <p className="text-sm font-mono text-gray-500 dark:text-gray-400">
                      Contract: {step.contractAddress.slice(0, 10)}...
                      {step.contractAddress.slice(-8)}
                    </p>
                    <p className="text-sm text-gray-700 dark:text-gray-200">
                      Amount: {step.amount}
                    </p>
                    {step.functionName === 'approve' && currentApprovalStatus && (
                      <p className="text-sm text-gray-600">
                        Current Allowance:{' '}
                        {step.title.includes('Token A')
                          ? currentApprovalStatus.tokenA.formattedAllowance ||
                            currentApprovalStatus.tokenA.currentAllowance ||
                            '0'
                          : step.title.includes('Token B')
                            ? currentApprovalStatus.tokenB.formattedAllowance ||
                              currentApprovalStatus.tokenB.currentAllowance ||
                              '0'
                            : step.currentAllowance || '0'}
                      </p>
                    )}
                    {step.functionName === 'approve' &&
                    currentApprovalStatus &&
                    (step.title.includes('Token A')
                      ? currentApprovalStatus.tokenA.hasApproval
                      : step.title.includes('Token B')
                        ? currentApprovalStatus.tokenB.hasApproval
                        : false) ? (
                      <Badge variant="default" className="mt-1">
                        ✅ Approved
                      </Badge>
                    ) : step.functionName === 'addLiquidity' &&
                      step.status === 'ready' ? (
                      <Badge variant="default" className="mt-1">
                        ✅ Ready to Execute
                      </Badge>
                    ) : step.status === 'pending' ? (
                      <Badge variant="secondary" className="mt-1">
                        ⏳ Approval Needed
                      </Badge>
                    ) : null}
                  </div>
                </div>

                {index === currentStep &&
                  !completedSteps.includes(index) &&
                  !(step.functionName === 'approve' &&
                    currentApprovalStatus &&
                    (step.title.includes('Token A')
                      ? currentApprovalStatus.tokenA.hasApproval
                      : step.title.includes('Token B')
                        ? currentApprovalStatus.tokenB.hasApproval
                        : false)) && (
                  <Button
                    onClick={() => handleExecuteStep(index)}
                    disabled={
                      isProcessing ||
                      isPending ||
                      isConfirming ||
                      (step.functionName === 'addLiquidity' &&
                        currentCanAddLiquidity === false) ||
                      (step.functionName === 'approve' &&
                        currentApprovalStatus &&
                        (step.title.includes('Token A')
                          ? currentApprovalStatus.tokenA.hasApproval
                          : step.title.includes('Token B')
                            ? currentApprovalStatus.tokenB.hasApproval
                            : false))
                    }
                    className="flex items-center space-x-2"
                  >
                    {(isPending || isConfirming) && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    <span>
                      {isPending
                        ? 'Confirming...'
                        : isConfirming
                          ? 'Processing...'
                          : step.functionName === 'addLiquidity' &&
                              currentCanAddLiquidity === false
                            ? 'Complete Approvals First'
                            : 'Execute'}
                    </span>
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Error Display */}
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg dark:bg-red-950/20 dark:border-red-900">
            <div className="flex items-center space-x-2">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <span className="text-red-700 font-semibold dark:text-red-200">Error:</span>
            </div>
            <p className="text-red-600 mt-1 dark:text-red-300">{error}</p>
          </div>
        )}

        {/* Current Transaction Status Card */}
        {(isPending || isConfirming) && hash && (
          <div className="p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 rounded-lg">
            <div className="flex items-center justify-center mb-3">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 dark:border-blue-400 mr-2"></div>
              <p className="text-lg font-semibold text-blue-700 dark:text-blue-300">
                {isPending ? 'Confirming...' : 'Processing...'}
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

        {/* Completed Transaction Hashes */}
        {transactionHashes.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-semibold text-gray-800 dark:text-gray-200">Completed Transactions:</h4>
            {transactionHashes.map((txHash) => (
              <div key={txHash} className="p-3 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400 mr-2" />
                    <span className="text-sm font-semibold text-green-700 dark:text-green-300">Completed</span>
                  </div>
                </div>
                
                <div className="p-2 bg-white dark:bg-neutral-800 rounded-md">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Transaction Hash:</p>
                  <div className="flex items-center gap-2">
                    <code className="text-xs text-gray-700 dark:text-gray-300 font-mono break-all flex-1">
                      {txHash}
                    </code>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(txHash);
                        setCopiedHash(txHash);
                        setTimeout(() => setCopiedHash(null), 2000);
                      }}
                      className="px-2 py-1 text-xs bg-gray-200 dark:bg-neutral-700 hover:bg-gray-300 dark:hover:bg-neutral-600 rounded text-gray-700 dark:text-gray-300 transition-colors"
                    >
                      {copiedHash === txHash ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </div>

                <a
                  href={`https://hashscan.io/testnet/tx/${txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 block text-center text-sm text-green-600 dark:text-green-400 hover:underline font-medium"
                >
                  View on HashScan →
                </a>
              </div>
            ))}
          </div>
        )}

        {/* Success Message - Only show when addLiquidity transaction is completed */}
        {(() => {
          const addLiquidityStepIndex = instructions.findIndex(
            (step) => step.functionName === 'addLiquidity',
          );
          const isLiquidityAdded =
            addLiquidityStepIndex !== -1 &&
            completedSteps.includes(addLiquidityStepIndex);
          return isLiquidityAdded;
        })() && (
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg dark:bg-green-950/20 dark:border-green-900">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <span className="text-green-700 font-semibold dark:text-green-200">Success!</span>
            </div>
            <p className="text-green-600 mt-1 dark:text-green-300">
              All transactions completed successfully. Your liquidity has been
              added to the pool!
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

