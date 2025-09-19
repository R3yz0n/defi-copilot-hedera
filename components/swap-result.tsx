'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  ArrowRightLeft,
  ExternalLink,
  Copy,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { toast } from '@/components/toast';
import { TokenSwap } from './token-swap';

// Original SwapResult component for the existing tokenSwap tool
interface SwapResultProps {
  result: {
    success: boolean;
    transactionHash?: string;
    fromToken?: {
      symbol: string;
      name: string;
      amount: number;
      address: string;
    };
    toToken?: {
      symbol: string;
      name: string;
      amount: number;
      address: string;
    };
    exchangeRate?: number;
    priceImpact?: number;
    minimumReceived?: number;
    gasEstimate?: number;
    error?: string;
  };
}

export function SwapResult({ result }: SwapResultProps) {
  if (result.success && result.transactionHash) {
    return (
      <Card className="w-full border-green-200 bg-green-50">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <CheckCircle className="h-16 w-16 text-green-500" />
          </div>
          <CardTitle className="text-2xl text-green-600">
            Swap Completed Successfully!
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center">
            <h3 className="text-xl font-semibold mb-2">
              {result.fromToken?.symbol} → {result.toToken?.symbol}
            </h3>
            <Badge variant="secondary" className="text-lg px-3 py-1">
              Exchange Rate: {result.exchangeRate?.toFixed(6) || 'N/A'}
            </Badge>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="swap-tx-hash"
                  className="text-sm font-medium text-muted-foreground"
                >
                  Transaction Hash
                </label>
                <div className="flex items-center gap-2 mt-1">
                  <code className="text-sm bg-muted px-2 py-1 rounded flex-1 truncate">
                    {result.transactionHash}
                  </code>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (result.transactionHash) {
                        navigator.clipboard.writeText(result.transactionHash);
                      }
                      toast({
                        type: 'success',
                        description: 'Transaction hash copied to clipboard',
                      });
                    }}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="gas-estimate"
                  className="text-sm font-medium text-muted-foreground"
                >
                  Gas Estimate
                </label>
                <p className="text-lg font-semibold mt-1">
                  {result.gasEstimate?.toFixed(6) || 'N/A'} HBAR
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="swapped-from"
                  className="text-sm font-medium text-muted-foreground"
                >
                  Swapped From
                </label>
                <p className="text-lg font-semibold mt-1">
                  {result.fromToken?.amount?.toLocaleString() || 'N/A'}{' '}
                  {result.fromToken?.symbol}
                </p>
              </div>

              <div>
                <label
                  htmlFor="received"
                  className="text-sm font-medium text-muted-foreground"
                >
                  Received
                </label>
                <p className="text-lg font-semibold mt-1">
                  {result.toToken?.amount?.toLocaleString() || 'N/A'}{' '}
                  {result.toToken?.symbol}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="price-impact"
                  className="text-sm font-medium text-muted-foreground"
                >
                  Price Impact
                </label>
                <p className="text-lg font-semibold mt-1">
                  {result.priceImpact?.toFixed(3) || 'N/A'}%
                </p>
              </div>

              <div>
                <label
                  htmlFor="minimum-received"
                  className="text-sm font-medium text-muted-foreground"
                >
                  Minimum Received
                </label>
                <p className="text-lg font-semibold mt-1">
                  {result.minimumReceived?.toLocaleString() || 'N/A'}{' '}
                  {result.toToken?.symbol}
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={() => {
                const config = `Swap Details:
From: ${result.fromToken?.symbol} (${result.fromToken?.amount})
To: ${result.toToken?.symbol} (${result.toToken?.amount})
Exchange Rate: ${result.exchangeRate?.toFixed(6)}
Price Impact: ${result.priceImpact?.toFixed(3)}%
Transaction: ${result.transactionHash}`;
                navigator.clipboard.writeText(config);
                toast({
                  type: 'success',
                  description: 'Swap details copied to clipboard',
                });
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
                  `https://hashscan.io/testnet/transaction/${result.transactionHash}`,
                  '_blank',
                )
              }
              className="flex-1"
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              View on Hashscan
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (result.error) {
    return (
      <Card className="w-full border-red-200 bg-red-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-700">
            <AlertCircle className="h-5 w-5" />
            Token Swap Failed
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-red-700">
            <p className="mb-4">An error occurred while swapping tokens.</p>
            <div className="bg-red-100 p-3 rounded border border-red-200">
              <p className="text-sm font-mono">{result.error}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full border-blue-200 bg-blue-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-blue-800">
          <ArrowRightLeft className="h-5 w-5" />
          Token Swap Ready
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-blue-700">
          <p className="mb-4">Your token swap is ready to be processed.</p>
        </div>
      </CardContent>
    </Card>
  );
}

interface TokenInfo {
  symbol: string;
  name: string;
  address: string;
  decimals: number;
  balance?: string;
  price?: number;
}

interface SwapConfig {
  tokenIn: TokenInfo;
  tokenOut: TokenInfo;
  amountIn: string;
  amountOut?: string;
  slippage: number;
  deadline: number;
  priceImpact?: number;
  exchangeRate?: number;
}

interface TokenSwapResultProps {
  success: boolean;
  requiresFrontend?: boolean;
  swapConfig?: SwapConfig;
  transactionHash?: string;
  amountIn?: string;
  amountOut?: string;
  exchangeRate?: number;
  priceImpact?: number;
  gasUsed?: number;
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

export function TokenSwapResult({
  success,
  requiresFrontend,
  swapConfig,
  transactionHash,
  amountIn,
  amountOut,
  exchangeRate,
  priceImpact,
  gasUsed,
  message,
  error,
}: TokenSwapResultProps) {
  if (requiresFrontend) {
    return <TokenSwap swapConfig={swapConfig} />;
  }

  if (success && transactionHash) {
    return (
      <Card className="w-full border-green-200 bg-green-50">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <CheckCircle className="h-16 w-16 text-green-500" />
          </div>
          <CardTitle className="text-2xl text-green-600">
            Swap Completed Successfully!
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center">
            <h3 className="text-xl font-semibold mb-2">Token Swap Executed</h3>
            <Badge variant="secondary" className="text-lg px-3 py-1">
              Exchange Rate: {exchangeRate ? exchangeRate.toFixed(6) : 'N/A'}
            </Badge>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="swap-tx-hash"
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

              {gasUsed && (
                <div>
                  <label
                    htmlFor="gas-used"
                    className="text-sm font-medium text-muted-foreground"
                  >
                    Gas Used
                  </label>
                  <p className="text-lg font-semibold mt-1">
                    {gasUsed.toLocaleString()} gas
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="swapped-from"
                  className="text-sm font-medium text-muted-foreground"
                >
                  Swapped From
                </label>
                <p className="text-lg font-semibold mt-1">
                  {amountIn
                    ? Number.parseFloat(amountIn).toLocaleString()
                    : 'N/A'}
                </p>
              </div>

              <div>
                <label
                  htmlFor="received"
                  className="text-sm font-medium text-muted-foreground"
                >
                  Received
                </label>
                <p className="text-lg font-semibold mt-1">
                  {amountOut
                    ? Number.parseFloat(amountOut).toLocaleString()
                    : 'N/A'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {priceImpact && (
                <div>
                  <label
                    htmlFor="price-impact"
                    className="text-sm font-medium text-muted-foreground"
                  >
                    Price Impact
                  </label>
                  <p className="text-lg font-semibold mt-1">
                    {priceImpact.toFixed(3)}%
                  </p>
                </div>
              )}

              {exchangeRate && (
                <div>
                  <label
                    htmlFor="exchange-rate"
                    className="text-sm font-medium text-muted-foreground"
                  >
                    Exchange Rate
                  </label>
                  <p className="text-lg font-semibold mt-1">
                    {exchangeRate.toFixed(6)}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={() => {
                const config = swapConfig
                  ? `Swap Configuration:
From: ${swapConfig.tokenIn.symbol} (${swapConfig.amountIn})
To: ${swapConfig.tokenOut.symbol} (${swapConfig.amountOut})
Slippage: ${swapConfig.slippage}%
Deadline: ${swapConfig.deadline} minutes`
                  : 'Token swap completed successfully';
                copyToClipboard(config, 'Swap configuration');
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
            Token Swap Failed
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-red-700">
            <p className="mb-4">
              {message || 'An error occurred while swapping tokens.'}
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
          <ArrowRightLeft className="h-5 w-5" />
          Token Swap Ready
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-blue-700">
          <p className="mb-4">
            {message || 'Your token swap is ready to be processed.'}
          </p>

          {swapConfig && (
            <div className="bg-white p-4 rounded-lg border border-blue-200 mb-4">
              <h4 className="font-semibold text-blue-800 mb-3">
                Swap Configuration:
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-blue-600">From:</span>
                  <span className="font-medium">
                    {swapConfig.tokenIn.symbol} ({swapConfig.amountIn})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-600">To:</span>
                  <span className="font-medium">
                    {swapConfig.tokenOut.symbol} ({swapConfig.amountOut})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-600">Slippage:</span>
                  <span className="font-medium">{swapConfig.slippage}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-600">Deadline:</span>
                  <span className="font-medium">
                    {swapConfig.deadline} minutes
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="bg-green-50 p-4 rounded-lg border border-green-200">
            <h4 className="font-semibold text-green-800 mb-2">Next Steps:</h4>
            <ol className="text-green-700 text-sm space-y-1">
              <li>1. Review the swap configuration above</li>
              <li>2. Ensure you have sufficient token balance</li>
              <li>3. Connect your wallet if not already connected</li>
              <li>4. Click "Swap Tokens" to complete the transaction</li>
            </ol>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
