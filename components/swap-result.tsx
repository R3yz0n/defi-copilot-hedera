'use client';

import cx from 'classnames';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  ArrowUpDown,
  CheckCircle,
  XCircle,
  ExternalLink,
  TrendingUp,
  TrendingDown,
  Clock,
  Zap,
} from 'lucide-react';
import { format } from 'date-fns';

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
    slippage?: number;
    gasEstimate?: number;
    network?: string;
    timestamp: string;
    message?: string;
    error?: string;
  };
}

export function SwapResult({ result }: SwapResultProps) {
  const formatAmount = (amount: number): string => {
    if (amount === 0) return '0';
    if (amount < 0.000001) return '< 0.000001';
    return amount.toFixed(6);
  };

  const formatTimestamp = (timestamp: string): string => {
    return format(new Date(timestamp), 'MMM d, yyyy HH:mm:ss');
  };

  if (!result.success) {
    return (
      <Card className="w-full max-w-md mx-auto border-red-200 bg-red-50/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-600">
            <XCircle className="h-5 w-5" />
            Swap Failed
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="text-red-600 font-medium">
              {result.error || 'Swap transaction failed'}
            </div>
            <div className="text-sm text-muted-foreground">
              Timestamp: {formatTimestamp(result.timestamp)}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md mx-auto border-green-200 bg-green-50/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-green-600">
          <CheckCircle className="h-5 w-5" />
          Swap Successful
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Success Message */}
        <div className="text-green-600 font-medium">{result.message}</div>

        {/* Swap Details */}
        <div className="space-y-3">
          {/* From Token */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center text-white font-bold text-sm">
                {result.fromToken?.symbol === 'HBAR'
                  ? '₪'
                  : result.fromToken?.symbol === 'USDC'
                    ? '$'
                    : result.fromToken?.symbol === 'USDT'
                      ? '₮'
                      : result.fromToken?.symbol === 'DAI'
                        ? '◈'
                        : result.fromToken?.symbol === 'WETH'
                          ? 'Ξ'
                          : '?'}
              </div>
              <div>
                <div className="font-medium">{result.fromToken?.symbol}</div>
                <div className="text-sm text-muted-foreground">
                  {result.fromToken?.name}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="font-medium">
                {formatAmount(result.fromToken?.amount || 0)}
              </div>
              <div className="text-sm text-muted-foreground">From</div>
            </div>
          </div>

          {/* Arrow */}
          <div className="flex justify-center">
            <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
          </div>

          {/* To Token */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-sm">
                {result.toToken?.symbol === 'HBAR'
                  ? '₪'
                  : result.toToken?.symbol === 'USDC'
                    ? '$'
                    : result.toToken?.symbol === 'USDT'
                      ? '₮'
                      : result.toToken?.symbol === 'DAI'
                        ? '◈'
                        : result.toToken?.symbol === 'WETH'
                          ? 'Ξ'
                          : '?'}
              </div>
              <div>
                <div className="font-medium">{result.toToken?.symbol}</div>
                <div className="text-sm text-muted-foreground">
                  {result.toToken?.name}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="font-medium">
                {formatAmount(result.toToken?.amount || 0)}
              </div>
              <div className="text-sm text-muted-foreground">To</div>
            </div>
          </div>
        </div>

        {/* Transaction Details */}
        <div className="space-y-2 p-3 bg-muted/30 rounded-lg">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Exchange Rate</span>
            <span>
              1 {result.fromToken?.symbol} = {result.exchangeRate?.toFixed(6)}{' '}
              {result.toToken?.symbol}
            </span>
          </div>

          {result.priceImpact !== undefined && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Price Impact</span>
              <span
                className={cx(
                  'flex items-center gap-1',
                  result.priceImpact > 0.5 ? 'text-red-500' : 'text-green-500',
                )}
              >
                {result.priceImpact > 0.5 ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                {result.priceImpact.toFixed(2)}%
              </span>
            </div>
          )}

          {result.minimumReceived !== undefined && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Minimum Received</span>
              <span>
                {formatAmount(result.minimumReceived)} {result.toToken?.symbol}
              </span>
            </div>
          )}

          {result.slippage !== undefined && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Slippage Tolerance</span>
              <span>{result.slippage}%</span>
            </div>
          )}

          {result.gasEstimate !== undefined && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Gas Used</span>
              <span className="flex items-center gap-1">
                <Zap className="h-3 w-3" />
                {result.gasEstimate} HBAR
              </span>
            </div>
          )}
        </div>

        {/* Transaction Hash */}
        {result.transactionHash && (
          <div className="space-y-2">
            <div className="text-sm font-medium">Transaction Hash</div>
            <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg">
              <code className="text-xs font-mono flex-1 truncate">
                {result.transactionHash}
              </code>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  // In a real implementation, this would open the transaction in a block explorer
                  navigator.clipboard.writeText(result.transactionHash || '');
                }}
                className="h-6 w-6 p-0"
              >
                <ExternalLink className="h-3 w-3" />
              </Button>
            </div>
          </div>
        )}

        {/* Network and Timestamp */}
        <div className="flex justify-between items-center text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatTimestamp(result.timestamp)}
          </div>
          <Badge variant="outline" className="text-xs">
            {result.network}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}
