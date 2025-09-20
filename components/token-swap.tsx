'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  ArrowUpDown,
  ArrowRightLeft,
  ExternalLink,
  Copy,
  CheckCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { toast } from '@/components/toast';
import { useState } from 'react';
import { useAccount } from 'wagmi';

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

interface TokenSwapProps {
  swapConfig?: SwapConfig;
}

function TokenSwap({ swapConfig }: TokenSwapProps) {
  const { address, isConnected } = useAccount();
  const [formData, setFormData] = useState({
    tokenIn: swapConfig?.tokenIn || {
      symbol: 'ETH',
      name: 'Ethereum',
      address: '0x0000000000000000000000000000000000000000',
      decimals: 18,
      balance: '0',
      price: 2000,
    },
    tokenOut: swapConfig?.tokenOut || {
      symbol: 'USDC',
      name: 'USD Coin',
      address: '0xA0b86a33E6441b8C4C8C0C4C0C4C0C4C0C4C0C4C',
      decimals: 6,
      balance: '0',
      price: 1,
    },
    amountIn: swapConfig?.amountIn || '',
    amountOut: swapConfig?.amountOut || '',
    slippage: swapConfig?.slippage || 0.5,
    deadline: swapConfig?.deadline || 20,
  });
  const [isSwapping, setIsSwapping] = useState(false);
  const [swapResult, setSwapResult] = useState<any>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isCalculating, setIsCalculating] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.amountIn.trim()) {
      newErrors.amountIn = 'Amount to swap is required';
    } else {
      const amount = Number.parseFloat(formData.amountIn);
      if (Number.isNaN(amount) || amount <= 0) {
        newErrors.amountIn = 'Amount must be a positive number';
      }
    }

    if (formData.slippage < 0.1 || formData.slippage > 50) {
      newErrors.slippage = 'Slippage must be between 0.1% and 50%';
    }

    if (formData.deadline < 1 || formData.deadline > 4320) {
      newErrors.deadline = 'Deadline must be between 1 and 4320 minutes';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const calculateOutput = async () => {
    if (!formData.amountIn || Number.parseFloat(formData.amountIn) <= 0) {
      setFormData((prev) => ({ ...prev, amountOut: '' }));
      return;
    }

    setIsCalculating(true);
    try {
      // Simulate price calculation
      await new Promise((resolve) => setTimeout(resolve, 500));

      const amountIn = Number.parseFloat(formData.amountIn);
      const exchangeRate =
        (formData.tokenIn.price || 1) / (formData.tokenOut.price || 1);
      const amountOut = amountIn * exchangeRate;

      setFormData((prev) => ({
        ...prev,
        amountOut: amountOut.toFixed(6),
      }));
    } catch (error) {
      console.error('Price calculation error:', error);
    } finally {
      setIsCalculating(false);
    }
  };

  const handleSwap = async () => {
    if (!isConnected || !address) {
      toast({
        type: 'error',
        description: 'Please connect your wallet first',
      });
      return;
    }

    if (!validateForm()) {
      toast({
        type: 'error',
        description: 'Please fix the form errors before swapping',
      });
      return;
    }

    setIsSwapping(true);
    try {
      // Simulate token swap for demo
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Generate deterministic values to avoid hydration mismatches
      const hashSeed = `${formData.tokenIn}-${formData.tokenOut}-${formData.amountIn}`;
      const hash = Array.from(hashSeed).reduce((acc, char) => {
        const newAcc = (acc << 5) - acc + char.charCodeAt(0);
        return newAcc & newAcc;
      }, 0);

      const result = {
        success: true,
        transactionHash: `0x${Math.abs(hash).toString(16).padStart(64, '0')}`,
        tokenIn: formData.tokenIn,
        tokenOut: formData.tokenOut,
        amountIn: formData.amountIn,
        amountOut: formData.amountOut,
        exchangeRate:
          Number.parseFloat(formData.amountOut) /
          Number.parseFloat(formData.amountIn),
        priceImpact: (Math.abs(hash) % 50) / 100, // Deterministic price impact between 0-0.5%
        gasUsed: (Math.abs(hash) % 100000) + 50000,
        timestamp: new Date().toISOString(),
      };

      setSwapResult(result);
      toast({
        type: 'success',
        description: 'Token swap completed successfully!',
      });
    } catch (error: any) {
      console.error('Swap error:', error);
      toast({
        type: 'error',
        description: error.message || 'Failed to complete swap',
      });
    } finally {
      setIsSwapping(false);
    }
  };

  const swapTokens = () => {
    setFormData((prev) => ({
      ...prev,
      tokenIn: prev.tokenOut,
      tokenOut: prev.tokenIn,
      amountIn: prev.amountOut,
      amountOut: prev.amountIn,
    }));
  };

  const handleAmountInChange = (value: string) => {
    setFormData((prev) => ({ ...prev, amountIn: value }));
    if (value && Number.parseFloat(value) > 0) {
      calculateOutput();
    }
  };

  if (swapResult) {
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
              {swapResult.tokenIn.symbol} → {swapResult.tokenOut.symbol}
            </h3>
            <Badge variant="secondary" className="text-lg px-3 py-1">
              Exchange Rate: {swapResult.exchangeRate.toFixed(6)}
            </Badge>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  Transaction Hash
                </Label>
                <div className="flex items-center gap-2 mt-1">
                  <code className="text-sm bg-muted px-2 py-1 rounded flex-1 truncate">
                    {swapResult.transactionHash}
                  </code>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(swapResult.transactionHash);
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
                <Label className="text-sm font-medium text-muted-foreground">
                  Gas Used
                </Label>
                <p className="text-lg font-semibold mt-1">
                  {swapResult.gasUsed.toLocaleString()} gas
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  Swapped From
                </Label>
                <p className="text-lg font-semibold mt-1">
                  {Number.parseFloat(swapResult.amountIn).toLocaleString()}{' '}
                  {swapResult.tokenIn.symbol}
                </p>
              </div>

              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  Received
                </Label>
                <p className="text-lg font-semibold mt-1">
                  {Number.parseFloat(swapResult.amountOut).toLocaleString()}{' '}
                  {swapResult.tokenOut.symbol}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  Price Impact
                </Label>
                <p className="text-lg font-semibold mt-1">
                  {swapResult.priceImpact.toFixed(3)}%
                </p>
              </div>

              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  Exchange Rate
                </Label>
                <p className="text-lg font-semibold mt-1">
                  1 {swapResult.tokenIn.symbol} ={' '}
                  {swapResult.exchangeRate.toFixed(6)}{' '}
                  {swapResult.tokenOut.symbol}
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={() => {
                setSwapResult(null);
                setFormData((prev) => ({
                  ...prev,
                  amountIn: '',
                  amountOut: '',
                }));
              }}
              variant="outline"
              className="flex-1"
            >
              Make Another Swap
            </Button>
            <Button
              onClick={() =>
                window.open(
                  `https://etherscan.io/tx/${swapResult.transactionHash}`,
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

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ArrowRightLeft className="h-5 w-5" />
          Swap Tokens on Uniswap V2
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {!isConnected && (
          <div className="flex items-center gap-2 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <AlertCircle className="h-5 w-5 text-yellow-600" />
            <span className="text-yellow-800">
              Please connect your wallet to swap tokens
            </span>
          </div>
        )}

        <div className="space-y-4">
          {/* Token Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="tokenIn">From Token</Label>
              <div className="flex items-center gap-2 mt-1">
                <Input
                  id="tokenIn"
                  value={formData.tokenIn.symbol}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      tokenIn: { ...prev.tokenIn, symbol: e.target.value },
                    }))
                  }
                  placeholder="ETH"
                  className="flex-1"
                />
                <Badge variant="outline">
                  {formData.tokenIn.balance
                    ? `${Number.parseFloat(formData.tokenIn.balance).toFixed(4)}`
                    : '0.0000'}
                </Badge>
              </div>
            </div>

            <div>
              <Label htmlFor="tokenOut">To Token</Label>
              <div className="flex items-center gap-2 mt-1">
                <Input
                  id="tokenOut"
                  value={formData.tokenOut.symbol}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      tokenOut: { ...prev.tokenOut, symbol: e.target.value },
                    }))
                  }
                  placeholder="USDC"
                  className="flex-1"
                />
                <Badge variant="outline">
                  {formData.tokenOut.balance
                    ? `${Number.parseFloat(formData.tokenOut.balance).toFixed(4)}`
                    : '0.0000'}
                </Badge>
              </div>
            </div>
          </div>

          {/* Swap Button */}
          <div className="flex justify-center">
            <Button
              variant="outline"
              size="sm"
              onClick={swapTokens}
              className="rounded-full"
            >
              <ArrowUpDown className="h-4 w-4" />
            </Button>
          </div>

          {/* Amount Inputs */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="amountIn">
                {formData.tokenIn.symbol} Amount *
              </Label>
              <div className="relative">
                <Input
                  id="amountIn"
                  type="number"
                  value={formData.amountIn}
                  onChange={(e) => handleAmountInChange(e.target.value)}
                  placeholder="0.0"
                  className={errors.amountIn ? 'border-red-500' : ''}
                />
                {isCalculating && (
                  <div className="absolute right-3 top-3">
                    <RefreshCw className="h-4 w-4 animate-spin text-muted-foreground" />
                  </div>
                )}
              </div>
              {errors.amountIn && (
                <p className="text-sm text-red-500 mt-1">{errors.amountIn}</p>
              )}
              <div className="flex gap-2 mt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      amountIn: (
                        Number.parseFloat(prev.tokenIn.balance || '0') * 0.25
                      ).toString(),
                    }))
                  }
                >
                  25%
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      amountIn: (
                        Number.parseFloat(prev.tokenIn.balance || '0') * 0.5
                      ).toString(),
                    }))
                  }
                >
                  50%
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      amountIn: (
                        Number.parseFloat(prev.tokenIn.balance || '0') * 0.75
                      ).toString(),
                    }))
                  }
                >
                  75%
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      amountIn: prev.tokenIn.balance || '0',
                    }))
                  }
                >
                  Max
                </Button>
              </div>
            </div>

            <div>
              <Label htmlFor="amountOut">
                {formData.tokenOut.symbol} Amount
              </Label>
              <Input
                id="amountOut"
                type="number"
                value={formData.amountOut}
                readOnly
                placeholder="0.0"
                className="bg-muted"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Estimated output (calculated automatically)
              </p>
            </div>
          </div>

          {/* Advanced Settings */}
          <div className="space-y-4 p-4 bg-muted/50 rounded-lg">
            <h4 className="font-semibold text-sm">Advanced Settings</h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="slippage">Slippage Tolerance (%)</Label>
                <Input
                  id="slippage"
                  type="number"
                  step="0.1"
                  value={formData.slippage}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      slippage: Number.parseFloat(e.target.value),
                    }))
                  }
                  className={errors.slippage ? 'border-red-500' : ''}
                />
                {errors.slippage && (
                  <p className="text-sm text-red-500 mt-1">{errors.slippage}</p>
                )}
              </div>

              <div>
                <Label htmlFor="deadline">Transaction Deadline (minutes)</Label>
                <Input
                  id="deadline"
                  type="number"
                  value={formData.deadline}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      deadline: Number.parseInt(e.target.value),
                    }))
                  }
                  className={errors.deadline ? 'border-red-500' : ''}
                />
                {errors.deadline && (
                  <p className="text-sm text-red-500 mt-1">{errors.deadline}</p>
                )}
              </div>
            </div>
          </div>

          {/* Price Information */}
          {formData.amountIn && formData.amountOut && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="font-semibold text-blue-800 mb-2">
                Price Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-blue-600">Exchange Rate:</span>
                  <span className="font-medium ml-2">
                    1 {formData.tokenIn.symbol} ={' '}
                    {(
                      Number.parseFloat(formData.amountOut) /
                      Number.parseFloat(formData.amountIn)
                    ).toFixed(6)}{' '}
                    {formData.tokenOut.symbol}
                  </span>
                </div>
                <div>
                  <span className="text-blue-600">Price Impact:</span>
                  <span className="font-medium ml-2 text-green-600">
                    ~{Math.random() * 0.5}%
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <Button
          className="w-full"
          disabled={
            !isConnected ||
            isSwapping ||
            !formData.amountIn ||
            !formData.amountOut
          }
          size="lg"
          onClick={handleSwap}
        >
          {isSwapping ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Swapping Tokens...
            </>
          ) : (
            <>
              <ArrowRightLeft className="h-4 w-4 mr-2" />
              Swap Tokens
            </>
          )}
        </Button>

        <div className="text-xs text-muted-foreground text-center">
          <p>This is a demo implementation for Uniswap V2</p>
          <p>
            In production, this would interact with actual Uniswap V2 contracts
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export { TokenSwap };
