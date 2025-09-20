'use client';

import React, { useState } from 'react';
import { useAccount } from 'wagmi';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import {
  checkTokenApproval,
  getTokenAllowance,
  checkMultipleTokenApprovals,
  checkInfiniteApproval,
  formatAllowance,
} from '@/lib/metamask-liquidity';

interface ApprovalResult {
  hasApproval: boolean;
  currentAllowance: string;
  requiredAmount: string;
  isInfinite: boolean;
  formattedAllowance: string;
}

export function TokenApprovalChecker() {
  const { address, isConnected } = useAccount();
  const [tokenAddress, setTokenAddress] = useState('');
  const [spenderAddress, setSpenderAddress] = useState('');
  const [requiredAmount, setRequiredAmount] = useState('');
  const [tokenDecimals, setTokenDecimals] = useState('18');
  const [tokenSymbol, setTokenSymbol] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<ApprovalResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const checkApproval = async () => {
    if (!isConnected || !address) {
      setError('Please connect your wallet first');
      return;
    }

    if (!tokenAddress || !spenderAddress || !requiredAmount) {
      setError('Please fill in all required fields');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const chainId = 296; // Hedera Testnet

      // Check if token has sufficient approval
      const approvalCheck = await checkTokenApproval({
        tokenAddress,
        ownerAddress: address,
        spenderAddress,
        requiredAmount,
        chainId,
      });

      // Get current allowance
      const currentAllowance = await getTokenAllowance({
        tokenAddress,
        ownerAddress: address,
        spenderAddress,
        chainId,
      });

      // Check if it's infinite approval
      const isInfinite = await checkInfiniteApproval({
        tokenAddress,
        ownerAddress: address,
        spenderAddress,
        chainId,
      });

      // Format allowance for display
      const formattedAllowance = formatAllowance({
        allowance: currentAllowance,
        decimals: Number.parseInt(tokenDecimals),
        symbol: tokenSymbol || 'TOKEN',
      });

      setResult({
        hasApproval: approvalCheck.hasApproval,
        currentAllowance,
        requiredAmount,
        isInfinite,
        formattedAllowance,
      });
    } catch (err: any) {
      setError(err.message || 'Failed to check approval');
    } finally {
      setIsLoading(false);
    }
  };

  const checkMultipleTokens = async () => {
    if (!isConnected || !address) {
      setError('Please connect your wallet first');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const chainId = 296; // Hedera Testnet
      const spenderAddress = '0x4160D2F9ee257Ca085026AdE3644b696A302958a'; // Uniswap Router

      // Example: Check multiple popular tokens
      const tokens = [
        {
          address: '0x0000000000000000000000000000000000000000', // HBAR (native)
          symbol: 'HBAR',
          requiredAmount: '1000000000000000000', // 1 HBAR
        },
        {
          address: '0x1234567890123456789012345678901234567890', // Example token
          symbol: 'EXAMPLE',
          requiredAmount: '1000000000000000000', // 1 token
        },
      ];

      const results = await checkMultipleTokenApprovals({
        tokens,
        ownerAddress: address,
        spenderAddress,
        chainId,
      });

      console.log('Multiple token approval results:', results);
      setError('Check console for multiple token results');
    } catch (err: any) {
      setError(err.message || 'Failed to check multiple approvals');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <span>🔍 ERC-20 Token Approval Checker</span>
          <Badge variant="outline">Hedera Testnet</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Input Form */}
        <div className="grid grid-cols-1 gap-4">
          <div>
            <Label htmlFor="tokenAddress">Token Contract Address</Label>
            <Input
              id="tokenAddress"
              placeholder="0x..."
              value={tokenAddress}
              onChange={(e) => setTokenAddress(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="spenderAddress">Spender Address (Router/DEX)</Label>
            <Input
              id="spenderAddress"
              placeholder="0x4160D2F9ee257Ca085026AdE3644b696A302958a"
              value={spenderAddress}
              onChange={(e) => setSpenderAddress(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="requiredAmount">Required Amount (wei)</Label>
              <Input
                id="requiredAmount"
                placeholder="1000000000000000000"
                value={requiredAmount}
                onChange={(e) => setRequiredAmount(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="tokenDecimals">Token Decimals</Label>
              <Input
                id="tokenDecimals"
                placeholder="18"
                value={tokenDecimals}
                onChange={(e) => setTokenDecimals(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="tokenSymbol">Token Symbol (for display)</Label>
            <Input
              id="tokenSymbol"
              placeholder="USDC"
              value={tokenSymbol}
              onChange={(e) => setTokenSymbol(e.target.value)}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-4">
          <Button
            onClick={checkApproval}
            disabled={isLoading || !isConnected}
            className="flex items-center space-x-2"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span>Check Approval</span>
          </Button>

          <Button
            onClick={checkMultipleTokens}
            disabled={isLoading || !isConnected}
            variant="outline"
            className="flex items-center space-x-2"
          >
            <span>Check Multiple Tokens</span>
          </Button>
        </div>

        {/* Results */}
        {result && (
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h4 className="font-semibold text-blue-800 mb-3">
              Approval Status
            </h4>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">
                  Has Sufficient Approval:
                </span>
                <div className="flex items-center space-x-2">
                  {result.hasApproval ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-red-500" />
                  )}
                  <Badge
                    variant={result.hasApproval ? 'default' : 'destructive'}
                  >
                    {result.hasApproval ? '✅ Approved' : '❌ Insufficient'}
                  </Badge>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Current Allowance:</span>
                <span className="text-sm font-mono">
                  {result.currentAllowance}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Required Amount:</span>
                <span className="text-sm font-mono">
                  {result.requiredAmount}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">
                  Formatted Allowance:
                </span>
                <span className="text-sm">{result.formattedAllowance}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Infinite Approval:</span>
                <Badge variant={result.isInfinite ? 'default' : 'secondary'}>
                  {result.isInfinite ? '♾️ Infinite' : '🔢 Limited'}
                </Badge>
              </div>
            </div>
          </div>
        )}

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

        {/* Usage Examples */}
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <h4 className="font-semibold text-gray-800 mb-2">Usage Examples</h4>
          <div className="space-y-2 text-sm text-gray-600">
            <p>
              <strong>Uniswap Router:</strong>{' '}
              0x4160D2F9ee257Ca085026AdE3644b696A302958a
            </p>
            <p>
              <strong>HBAR (Native):</strong>{' '}
              0x0000000000000000000000000000000000000000
            </p>
            <p>
              <strong>1 Token (18 decimals):</strong> 1000000000000000000
            </p>
            <p>
              <strong>1 USDC (6 decimals):</strong> 1000000
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
