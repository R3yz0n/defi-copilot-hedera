'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Droplets,
  ExternalLink,
  Copy,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { toast } from '@/components/toast';
import { LiquidityAddition } from './liquidity-addition';

interface TokenInfo {
  symbol: string;
  name: string;
  address: string;
  decimals: number;
  balance?: string;
}

interface LiquidityConfig {
  tokenA: TokenInfo;
  tokenB: TokenInfo;
  amountA: string;
  amountB: string;
  slippage: number;
  deadline: number;
}

interface LiquidityResultProps {
  success: boolean;
  requiresFrontend?: boolean;
  liquidityConfig?: LiquidityConfig;
  transactionHash?: string;
  liquidityTokenAddress?: string;
  liquidityAmount?: string;
  poolAddress?: string;
  message?: string;
  error?: string;
}

function copyToClipboard(text: string, label: string): void {
  navigator.clipboard.writeText(text);
  toast({
    type: 'success',
    description: `${label} copied to clipboard`,
  });
}

export function LiquidityResult({
  success,
  requiresFrontend,
  liquidityConfig,
  transactionHash,
  liquidityTokenAddress,
  liquidityAmount,
  poolAddress,
  message,
  error,
}: LiquidityResultProps) {
  if (requiresFrontend) {
    return <LiquidityAddition liquidityConfig={liquidityConfig} />;
  }

  if (success && transactionHash) {
    // Save LP token address to localStorage for swap component access
    React.useEffect(() => {
      if (liquidityTokenAddress) {
        const existingTokens = JSON.parse(localStorage.getItem('deployedTokens') || '[]');
        
        // Validate address format before storing
        if (liquidityTokenAddress &&
            typeof liquidityTokenAddress === 'string' &&
            liquidityTokenAddress.startsWith('0x') &&
            liquidityTokenAddress.length === 42 &&
            !existingTokens.includes(liquidityTokenAddress)) {
          existingTokens.push(liquidityTokenAddress);
          localStorage.setItem('deployedTokens', JSON.stringify(existingTokens));
          console.log('LP token address saved to localStorage:', liquidityTokenAddress);
        } else {
          console.warn('Invalid LP token address format:', liquidityTokenAddress);
        }
      }
    }, [liquidityTokenAddress]);

    return (
      <Card className="w-full border-green-200 bg-green-50">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <CheckCircle className="h-16 w-16 text-green-500" />
          </div>
          <CardTitle className="text-2xl text-green-600">
            Liquidity Added Successfully!
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center">
            <h3 className="text-xl font-semibold mb-2">
              Liquidity Pool Created
            </h3>
            <Badge variant="secondary" className="text-lg px-3 py-1">
              LP Tokens:{' '}
              {liquidityAmount
                ? Number.parseFloat(liquidityAmount).toLocaleString()
                : 'N/A'}
            </Badge>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="tx-hash"
                  className="text-sm font-medium text-muted-foreground"
                >
                  Transaction Hash
                </label>
                <div className="flex items-center gap-2 mt-1">
                  <code className="text-sm bg-muted px-2 py-1 rounded flex-1 truncate">
                    {transactionHash}
                  </code>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      copyToClipboard(transactionHash, 'Transaction hash')
                    }
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {poolAddress && (
                <div>
                  <label
                    htmlFor="pool-address"
                    className="text-sm font-medium text-muted-foreground"
                  >
                    Pool Address
                  </label>
                  <div className="flex items-center gap-2 mt-1">
                    <code className="text-sm bg-muted px-2 py-1 rounded flex-1 truncate">
                      {poolAddress}
                    </code>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        copyToClipboard(poolAddress, 'Pool address')
                      }
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {liquidityTokenAddress && (
              <div>
                <label
                  htmlFor="liquidity-token-address"
                  className="text-sm font-medium text-muted-foreground"
                >
                  Liquidity Token Address
                </label>
                <div className="flex items-center gap-2 mt-1">
                  <code className="text-sm bg-muted px-2 py-1 rounded flex-1 truncate">
                    {liquidityTokenAddress}
                  </code>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      copyToClipboard(
                        liquidityTokenAddress,
                        'Liquidity token address',
                      )
                    }
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <Button
              onClick={() => {
                const config = liquidityConfig
                  ? `Liquidity Configuration:
Token A: ${liquidityConfig.tokenA.symbol} (${liquidityConfig.amountA})
Token B: ${liquidityConfig.tokenB.symbol} (${liquidityConfig.amountB})
Slippage: ${liquidityConfig.slippage}%
Deadline: ${liquidityConfig.deadline} minutes`
                  : 'Liquidity added successfully';
                copyToClipboard(config, 'Liquidity configuration');
              }}
              variant="outline"
              className="flex-1"
            >
              <Copy className="h-4 w-4 mr-2" />
              Copy Details
            </Button>
            <Button
              onClick={() =>
                window.open(
                  `https://etherscan.io/tx/${transactionHash}`,
                  '_blank',
                )
              }
              className="flex-1"
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              View on Etherscan
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="w-full border-red-200 bg-red-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-700">
            <AlertCircle className="h-5 w-5" />
            Liquidity Addition Failed
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-red-700">
            <p className="mb-4">
              {message || 'An error occurred while adding liquidity.'}
            </p>
            {error && (
              <div className="bg-red-100 p-3 rounded border border-red-200">
                <p className="text-sm font-mono">{error}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full border-blue-200 bg-blue-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-blue-800">
          <Droplets className="h-5 w-5" />
          Liquidity Addition Ready
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-blue-700">
          <p className="mb-4">
            {message || 'Your liquidity addition is ready to be processed.'}
          </p>

          {liquidityConfig && (
            <div className="bg-white p-4 rounded-lg border border-blue-200 mb-4">
              <h4 className="font-semibold text-blue-800 mb-3">
                Pool Configuration:
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-blue-600">Token A:</span>
                  <span className="font-medium">
                    {liquidityConfig.tokenA.symbol} ({liquidityConfig.amountA})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-600">Token B:</span>
                  <span className="font-medium">
                    {liquidityConfig.tokenB.symbol} ({liquidityConfig.amountB})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-600">Slippage:</span>
                  <span className="font-medium">
                    {liquidityConfig.slippage}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-600">Deadline:</span>
                  <span className="font-medium">
                    {liquidityConfig.deadline} minutes
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="bg-green-50 p-4 rounded-lg border border-green-200">
            <h4 className="font-semibold text-green-800 mb-2">Next Steps:</h4>
            <ol className="text-green-700 text-sm space-y-1">
              <li>1. Review the pool configuration above</li>
              <li>2. Ensure you have sufficient token balances</li>
              <li>3. Connect your wallet if not already connected</li>
              <li>4. Click "Add Liquidity" to complete the transaction</li>
            </ol>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
