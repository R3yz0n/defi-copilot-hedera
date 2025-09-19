'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Droplets,
  Plus,
  ArrowUpDown,
  ExternalLink,
  Copy,
  CheckCircle,
  AlertCircle,
  Loader2,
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
}

interface LiquidityConfig {
  tokenA: TokenInfo;
  tokenB: TokenInfo;
  amountA: string;
  amountB: string;
  slippage: number;
  deadline: number;
}

interface LiquidityAdditionProps {
  liquidityConfig?: LiquidityConfig;
}

function LiquidityAddition({ liquidityConfig }: LiquidityAdditionProps) {
  const { address, isConnected } = useAccount();
  const [formData, setFormData] = useState({
    tokenA: liquidityConfig?.tokenA || {
      symbol: 'ETH',
      name: 'Ethereum',
      address: '0x0000000000000000000000000000000000000000',
      decimals: 18,
      balance: '0',
    },
    tokenB: liquidityConfig?.tokenB || {
      symbol: 'USDC',
      name: 'USD Coin',
      address: '0xA0b86a33E6441b8C4C8C0C4C0C4C0C4C0C4C0C4C',
      decimals: 6,
      balance: '0',
    },
    amountA: liquidityConfig?.amountA || '',
    amountB: liquidityConfig?.amountB || '',
    slippage: liquidityConfig?.slippage || 0.5,
    deadline: liquidityConfig?.deadline || 20,
  });
  const [isAdding, setIsAdding] = useState(false);
  const [liquidityResult, setLiquidityResult] = useState<any>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.amountA.trim()) {
      newErrors.amountA = 'Amount A is required';
    } else {
      const amount = Number.parseFloat(formData.amountA);
      if (Number.isNaN(amount) || amount <= 0) {
        newErrors.amountA = 'Amount A must be a positive number';
      }
    }

    if (!formData.amountB.trim()) {
      newErrors.amountB = 'Amount B is required';
    } else {
      const amount = Number.parseFloat(formData.amountB);
      if (Number.isNaN(amount) || amount <= 0) {
        newErrors.amountB = 'Amount B must be a positive number';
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

  const handleAddLiquidity = async () => {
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
        description: 'Please fix the form errors before adding liquidity',
      });
      return;
    }

    setIsAdding(true);
    try {
      // Simulate liquidity addition for demo
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const result = {
        success: true,
        transactionHash: `0x${Math.random().toString(16).substr(2, 64)}`,
        liquidityTokenAddress: `0x${Math.random().toString(16).substr(2, 40)}`,
        liquidityAmount: (
          Number.parseFloat(formData.amountA) +
          Number.parseFloat(formData.amountB)
        ).toString(),
        tokenA: formData.tokenA,
        tokenB: formData.tokenB,
        amountA: formData.amountA,
        amountB: formData.amountB,
        poolAddress: `0x${Math.random().toString(16).substr(2, 40)}`,
        timestamp: new Date().toISOString(),
      };

      setLiquidityResult(result);
      toast({
        type: 'success',
        description: 'Liquidity added successfully!',
      });
    } catch (error: any) {
      console.error('Liquidity addition error:', error);
      toast({
        type: 'error',
        description: error.message || 'Failed to add liquidity',
      });
    } finally {
      setIsAdding(false);
    }
  };

  const swapTokens = () => {
    setFormData((prev) => ({
      ...prev,
      tokenA: prev.tokenB,
      tokenB: prev.tokenA,
      amountA: prev.amountB,
      amountB: prev.amountA,
    }));
  };

  if (liquidityResult) {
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
              {liquidityResult.tokenA.symbol}/{liquidityResult.tokenB.symbol}{' '}
              Pool
            </h3>
            <Badge variant="secondary" className="text-lg px-3 py-1">
              LP Tokens:{' '}
              {Number.parseFloat(
                liquidityResult.liquidityAmount,
              ).toLocaleString()}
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
                    {liquidityResult.transactionHash}
                  </code>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        liquidityResult.transactionHash,
                      );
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
                  Pool Address
                </Label>
                <div className="flex items-center gap-2 mt-1">
                  <code className="text-sm bg-muted px-2 py-1 rounded flex-1 truncate">
                    {liquidityResult.poolAddress}
                  </code>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        liquidityResult.poolAddress,
                      );
                      toast({
                        type: 'success',
                        description: 'Pool address copied to clipboard',
                      });
                    }}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  {liquidityResult.tokenA.symbol} Added
                </Label>
                <p className="text-lg font-semibold mt-1">
                  {Number.parseFloat(liquidityResult.amountA).toLocaleString()}{' '}
                  {liquidityResult.tokenA.symbol}
                </p>
              </div>

              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  {liquidityResult.tokenB.symbol} Added
                </Label>
                <p className="text-lg font-semibold mt-1">
                  {Number.parseFloat(liquidityResult.amountB).toLocaleString()}{' '}
                  {liquidityResult.tokenB.symbol}
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={() => {
                setLiquidityResult(null);
                setFormData((prev) => ({
                  ...prev,
                  amountA: '',
                  amountB: '',
                }));
              }}
              variant="outline"
              className="flex-1"
            >
              Add More Liquidity
            </Button>
            <Button
              onClick={() =>
                window.open(
                  `https://etherscan.io/tx/${liquidityResult.transactionHash}`,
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
          <Droplets className="h-5 w-5" />
          Add Liquidity to Uniswap V2
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {!isConnected && (
          <div className="flex items-center gap-2 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <AlertCircle className="h-5 w-5 text-yellow-600" />
            <span className="text-yellow-800">
              Please connect your wallet to add liquidity
            </span>
          </div>
        )}

        <div className="space-y-4">
          {/* Token Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="tokenA">Token A</Label>
              <div className="flex items-center gap-2 mt-1">
                <Input
                  id="tokenA"
                  value={formData.tokenA.symbol}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      tokenA: { ...prev.tokenA, symbol: e.target.value },
                    }))
                  }
                  placeholder="ETH"
                  className="flex-1"
                />
                <Badge variant="outline">
                  {formData.tokenA.balance
                    ? `${Number.parseFloat(formData.tokenA.balance).toFixed(4)}`
                    : '0.0000'}
                </Badge>
              </div>
            </div>

            <div>
              <Label htmlFor="tokenB">Token B</Label>
              <div className="flex items-center gap-2 mt-1">
                <Input
                  id="tokenB"
                  value={formData.tokenB.symbol}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      tokenB: { ...prev.tokenB, symbol: e.target.value },
                    }))
                  }
                  placeholder="USDC"
                  className="flex-1"
                />
                <Badge variant="outline">
                  {formData.tokenB.balance
                    ? `${Number.parseFloat(formData.tokenB.balance).toFixed(4)}`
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="amountA">{formData.tokenA.symbol} Amount *</Label>
              <Input
                id="amountA"
                type="number"
                value={formData.amountA}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, amountA: e.target.value }))
                }
                placeholder="0.0"
                className={errors.amountA ? 'border-red-500' : ''}
              />
              {errors.amountA && (
                <p className="text-sm text-red-500 mt-1">{errors.amountA}</p>
              )}
            </div>

            <div>
              <Label htmlFor="amountB">{formData.tokenB.symbol} Amount *</Label>
              <Input
                id="amountB"
                type="number"
                value={formData.amountB}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, amountB: e.target.value }))
                }
                placeholder="0.0"
                className={errors.amountB ? 'border-red-500' : ''}
              />
              {errors.amountB && (
                <p className="text-sm text-red-500 mt-1">{errors.amountB}</p>
              )}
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
        </div>

        <Button
          className="w-full"
          disabled={!isConnected || isAdding}
          size="lg"
          onClick={handleAddLiquidity}
        >
          {isAdding ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Adding Liquidity...
            </>
          ) : (
            <>
              <Plus className="h-4 w-4 mr-2" />
              Add Liquidity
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

export { LiquidityAddition };
