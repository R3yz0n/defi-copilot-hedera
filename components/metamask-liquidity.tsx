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
import { CheckCircle, AlertCircle, Loader2, ExternalLink } from 'lucide-react';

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

  // Update local state when props change
  React.useEffect(() => {
    setCurrentApprovalStatus(approvalStatus);
    setCurrentCanAddLiquidity(canAddLiquidity);
  }, [approvalStatus, canAddLiquidity]);
  const { address, isConnected } = useAccount();
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [transactionHashes, setTransactionHashes] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const processedHashesRef = useRef<Set<string>>(new Set());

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

      // Check both token approvals
      const [tokenAApproval, tokenBApproval] = await Promise.all([
        checkTokenApproval({
          tokenAddress: approvalStatus.tokenA.requiredAmount
            ? instructions.find((step) => step.title.includes('Token A'))
                ?.contractAddress || ''
            : '',
          ownerAddress: address,
          spenderAddress: routerAddress,
          requiredAmount: approvalStatus.tokenA.requiredAmount,
          chainId,
        }),
        checkTokenApproval({
          tokenAddress: approvalStatus.tokenB.requiredAmount
            ? instructions.find((step) => step.title.includes('Token B'))
                ?.contractAddress || ''
            : '',
          ownerAddress: address,
          spenderAddress: routerAddress,
          requiredAmount: approvalStatus.tokenB.requiredAmount,
          chainId,
        }),
      ]);

      // Update local state
      const newApprovalStatus = {
        tokenA: {
          hasApproval: tokenAApproval.hasApproval,
          currentAllowance: tokenAApproval.currentAllowance,
          requiredAmount: approvalStatus.tokenA.requiredAmount,
        },
        tokenB: {
          hasApproval: tokenBApproval.hasApproval,
          currentAllowance: tokenBApproval.currentAllowance,
          requiredAmount: approvalStatus.tokenB.requiredAmount,
        },
      };

      setCurrentApprovalStatus(newApprovalStatus);
      setCurrentCanAddLiquidity(
        tokenAApproval.hasApproval && tokenBApproval.hasApproval,
      );

      console.log('Approval status refreshed:', {
        tokenAApproval,
        tokenBApproval,
        canAddLiquidity:
          tokenAApproval.hasApproval && tokenBApproval.hasApproval,
      });
    } catch (error) {
      console.error('Error refreshing approval status:', error);
    }
  };

  const handleExecuteStep = async (stepIndex: number) => {
    if (!isConnected || !address) {
      setError('Please connect your MetaMask wallet first');
      return;
    }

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
        writeContract(contractCall);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to execute transaction');
      setIsProcessing(false);
    }
  };

  // Handle transaction completion
  React.useEffect(() => {
    if (isConfirmed && hash && !processedHashesRef.current.has(hash)) {
      // Mark this hash as processed to prevent duplicate processing
      processedHashesRef.current.add(hash);

      setTransactionHashes((prev) => [...prev, hash]);
      setCompletedSteps((prevSteps) => [...prevSteps, currentStep]);

      // Check if this was an approval transaction and refresh approval status
      const currentStepData = instructions[currentStep];
      if (currentStepData && currentStepData.functionName === 'approve') {
        console.log('Approval transaction completed, refreshing status...');
        // Add a small delay to ensure the transaction is fully processed on-chain
        setTimeout(() => {
          refreshApprovalStatus();
        }, 2000);
      }

      if (currentStep < instructions.length - 1) {
        setCurrentStep((prevStep) => prevStep + 1);
      } else {
        // All steps completed - use callback to get current transactionHashes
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
  ]);

  // Cleanup effect
  React.useEffect(() => {
    return () => {
      processedHashesRef.current.clear();
    };
  }, []);

  // Handle write errors
  React.useEffect(() => {
    if (writeError) {
      setError(writeError.message || 'Transaction failed');
      setIsProcessing(false);
    }
  }, [writeError]);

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
            <h4 className="font-semibold text-blue-800 mb-2 dark:text-blue-200">
              Approval Status
            </h4>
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
                  Required: {currentApprovalStatus.tokenA.requiredAmount}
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
                  Required: {currentApprovalStatus.tokenB.requiredAmount}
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
                    {step.currentAllowance && (
                      <p className="text-sm text-gray-600">
                        Current Allowance: {step.currentAllowance}
                      </p>
                    )}
                    {step.status === 'ready' && (
                      <Badge variant="default" className="mt-1">
                        ✅ Ready to Execute
                      </Badge>
                    )}
                    {step.status === 'pending' && (
                      <Badge variant="secondary" className="mt-1">
                        ⏳ Approval Needed
                      </Badge>
                    )}
                  </div>
                </div>

                {index === currentStep && !completedSteps.includes(index) && (
                  <Button
                    onClick={() => handleExecuteStep(index)}
                    disabled={
                      isProcessing ||
                      isPending ||
                      isConfirming ||
                      (step.functionName === 'addLiquidity' &&
                        currentCanAddLiquidity === false)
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

        {/* Transaction Hashes */}
        {transactionHashes.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-semibold">Transaction Hashes:</h4>
            {transactionHashes.map((hash) => (
              <div key={hash} className="flex items-center space-x-2">
                <span className="text-sm font-mono bg-gray-100 px-2 py-1 rounded dark:bg-neutral-800">
                  {hash.slice(0, 10)}...{hash.slice(-8)}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    window.open(
                      `https://hashscan.io/testnet/transaction/${hash}`,
                      '_blank',
                    )
                  }
                >
                  <ExternalLink className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Success Message */}
        {completedSteps.length === instructions.length && (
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
