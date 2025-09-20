'use client';

import React, { useState } from 'react';
import {
  useAccount,
  useWriteContract,
  useWaitForTransactionReceipt,
} from 'wagmi';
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
  }>;
  liquidityData: any;
  onComplete?: (result: any) => void;
}

export function MetaMaskLiquidity({
  instructions,
  liquidityData,
  onComplete,
}: MetaMaskLiquidityProps) {
  const { address, isConnected } = useAccount();
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [transactionHashes, setTransactionHashes] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    if (isConfirmed && hash) {
      setTransactionHashes((prev) => [...prev, hash]);
      setCompletedSteps((prev) => [...prev, currentStep]);

      if (currentStep < instructions.length - 1) {
        setCurrentStep((prev) => prev + 1);
      } else {
        // All steps completed
        onComplete?.({
          success: true,
          transactionHashes,
          message: 'Liquidity added successfully!',
        });
      }

      setIsProcessing(false);
    }
  }, [
    isConfirmed,
    hash,
    currentStep,
    instructions.length,
    transactionHashes,
    onComplete,
  ]);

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
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <span>🚀 MetaMask Liquidity Addition</span>
          <Badge variant="outline">
            Step {currentStep + 1} of {instructions.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Progress Steps */}
        <div className="space-y-4">
          {instructions.map((step, index) => (
            <div
              key={`${step.step}-${step.contractAddress}`}
              className={`p-4 rounded-lg border ${
                index === currentStep
                  ? 'border-blue-500 bg-blue-50'
                  : completedSteps.includes(index)
                    ? 'border-green-500 bg-green-50'
                    : 'border-gray-200 bg-gray-50'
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
                    <p className="text-sm text-gray-600">{step.description}</p>
                    <p className="text-sm font-mono text-gray-500">
                      Contract: {step.contractAddress.slice(0, 10)}...
                      {step.contractAddress.slice(-8)}
                    </p>
                    <p className="text-sm text-gray-700">
                      Amount: {step.amount}
                    </p>
                  </div>
                </div>

                {index === currentStep && (
                  <Button
                    onClick={() => handleExecuteStep(index)}
                    disabled={isProcessing || isPending || isConfirming}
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
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center space-x-2">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <span className="text-red-700 font-semibold">Error:</span>
            </div>
            <p className="text-red-600 mt-1">{error}</p>
          </div>
        )}

        {/* Transaction Hashes */}
        {transactionHashes.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-semibold">Transaction Hashes:</h4>
            {transactionHashes.map((hash) => (
              <div key={hash} className="flex items-center space-x-2">
                <span className="text-sm font-mono bg-gray-100 px-2 py-1 rounded">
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
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <span className="text-green-700 font-semibold">Success!</span>
            </div>
            <p className="text-green-600 mt-1">
              All transactions completed successfully. Your liquidity has been
              added to the pool!
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
