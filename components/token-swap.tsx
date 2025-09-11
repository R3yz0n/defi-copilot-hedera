'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ArrowUpDown, RefreshCw, TrendingUp, Wallet } from 'lucide-react';
import { useAccount } from 'wagmi';
import { toast } from '@/components/toast';
import cx from 'classnames';

// Popular tokens configuration
const POPULAR_TOKENS = [
  {
    symbol: 'HBAR',
    name: 'Hedera Hashgraph',
    address: '0x0000000000000000000000000000000000000000', // Native token
    decimals: 18,
    logo: '₪',
    color: 'bg-purple-500',
  },
  {
    symbol: 'USDC',
    name: 'USD Coin',
    address: '0x1234567890123456789012345678901234567890', // Placeholder
    decimals: 6,
    logo: '$',
    color: 'bg-blue-500',
  },
  {
    symbol: 'USDT',
    name: 'Tether USD',
    address: '0x2345678901234567890123456789012345678901', // Placeholder
    decimals: 6,
    logo: '₮',
    color: 'bg-green-500',
  },
  {
    symbol: 'DAI',
    name: 'Dai Stablecoin',
    address: '0x3456789012345678901234567890123456789012', // Placeholder
    decimals: 18,
    logo: '◈',
    color: 'bg-yellow-500',
  },
  {
    symbol: 'WETH',
    name: 'Wrapped Ethereum',
    address: '0x4567890123456789012345678901234567890123', // Placeholder
    decimals: 18,
    logo: 'Ξ',
    color: 'bg-indigo-500',
  },
];

interface TokenBalance {
  symbol: string;
  balance: number;
  balanceFormatted: string;
  usdValue?: number;
}

interface SwapQuote {
  inputAmount: number;
  outputAmount: number;
  priceImpact: number;
  minimumReceived: number;
  exchangeRate: number;
  gasEstimate: number;
}

export function TokenSwap() {
  const { address, isConnected } = useAccount();
  const [fromToken, setFromToken] = useState(POPULAR_TOKENS[0]);
  const [toToken, setToToken] = useState(POPULAR_TOKENS[1]);
  const [fromAmount, setFromAmount] = useState('');
  const [toAmount, setToAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSwapping, setIsSwapping] = useState(false);
  const [balances, setBalances] = useState<TokenBalance[]>([]);
  const [quote, setQuote] = useState<SwapQuote | null>(null);
  const [slippage, setSlippage] = useState(0.5);

  // Fetch token balances
  const fetchBalances = async () => {
    if (!isConnected || !address) return;

    setIsLoading(true);
    try {
      // Simulate fetching balances for each token
      const mockBalances: TokenBalance[] = POPULAR_TOKENS.map(
        (token, index) => ({
          symbol: token.symbol,
          balance: Math.random() * 1000, // Mock balance
          balanceFormatted: (Math.random() * 1000).toFixed(6),
          usdValue: Math.random() * 1000 * (index + 1),
        }),
      );

      setBalances(mockBalances);
    } catch (error) {
      toast({
        type: 'error',
        description: 'Failed to fetch token balances',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Get quote for swap
  const getSwapQuote = async (
    inputAmount: number,
    fromToken: any,
    toToken: any,
  ) => {
    if (!inputAmount || inputAmount <= 0) return;

    try {
      // Simulate getting a quote
      const mockQuote: SwapQuote = {
        inputAmount,
        outputAmount: inputAmount * 0.98, // Mock exchange rate
        priceImpact: 0.1,
        minimumReceived: inputAmount * 0.98 * (1 - slippage / 100),
        exchangeRate: 0.98,
        gasEstimate: 0.001,
      };

      setQuote(mockQuote);
      setToAmount(mockQuote.outputAmount.toFixed(6));
    } catch (error) {
      console.error('Error getting quote:', error);
    }
  };

  // Handle swap
  const handleSwap = async () => {
    if (!isConnected || !address || !fromAmount || !quote) return;

    setIsSwapping(true);
    try {
      // Simulate swap transaction
      await new Promise((resolve) => setTimeout(resolve, 2000));

      toast({
        type: 'success',
        description: `Successfully swapped ${fromAmount} ${fromToken.symbol} for ${toAmount} ${toToken.symbol}`,
      });

      // Reset form
      setFromAmount('');
      setToAmount('');
      setQuote(null);

      // Refresh balances
      await fetchBalances();
    } catch (error) {
      toast({
        type: 'error',
        description: 'Swap transaction failed',
      });
    } finally {
      setIsSwapping(false);
    }
  };

  // Swap tokens (reverse selection)
  const swapTokens = () => {
    const tempToken = fromToken;
    setFromToken(toToken);
    setToToken(tempToken);
    setFromAmount(toAmount);
    setToAmount(fromAmount);
    setQuote(null);
  };

  // Handle amount change
  const handleFromAmountChange = (value: string) => {
    setFromAmount(value);
    const numValue = Number.parseFloat(value);
    if (numValue > 0) {
      getSwapQuote(numValue, fromToken, toToken);
    } else {
      setToAmount('');
      setQuote(null);
    }
  };

  // Get balance for a token
  const getTokenBalance = (symbol: string) => {
    return balances.find((b) => b.symbol === symbol)?.balanceFormatted || '0';
  };

  // Load balances on mount
  useEffect(() => {
    if (isConnected) {
      fetchBalances();
    }
  }, [isConnected, address]);

  if (!isConnected) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Token Swap
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Wallet className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">
              Connect your wallet to start swapping tokens
            </p>
            <appkit-button />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto space-y-4">
      {/* Token Balances */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Wallet className="h-4 w-4" />
              Your Balances
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={fetchBalances}
              disabled={isLoading}
            >
              <RefreshCw
                className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
              />
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2">
            {balances.map((balance) => (
              <div
                key={balance.symbol}
                className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
              >
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold">
                    {
                      POPULAR_TOKENS.find((t) => t.symbol === balance.symbol)
                        ?.logo
                    }
                  </div>
                  <span className="text-sm font-medium">{balance.symbol}</span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium">
                    {balance.balanceFormatted}
                  </div>
                  {balance.usdValue && (
                    <div className="text-xs text-muted-foreground">
                      ${balance.usdValue.toFixed(2)}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Swap Interface */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Token Swap
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* From Token */}
          <div className="space-y-2">
            <label
              htmlFor="from-token-select"
              className="text-sm font-medium text-muted-foreground"
            >
              From
            </label>
            <div className="flex gap-2">
              <Select
                value={fromToken.symbol}
                onValueChange={(value) => {
                  const token = POPULAR_TOKENS.find((t) => t.symbol === value);
                  if (token) setFromToken(token);
                }}
              >
                <SelectTrigger id="from-token-select" className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {POPULAR_TOKENS.map((token) => (
                    <SelectItem key={token.symbol} value={token.symbol}>
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-4 h-4 rounded-full ${token.color} flex items-center justify-center text-xs text-white`}
                        >
                          {token.logo}
                        </div>
                        {token.symbol}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                id="from-amount-input"
                type="number"
                placeholder="0.0"
                value={fromAmount}
                onChange={(e) => handleFromAmountChange(e.target.value)}
                className="flex-1"
              />
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Balance: {getTokenBalance(fromToken.symbol)}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setFromAmount(getTokenBalance(fromToken.symbol))}
                className="h-auto p-0 text-xs"
              >
                Max
              </Button>
            </div>
          </div>

          {/* Swap Button */}
          <div className="flex justify-center">
            <Button
              variant="outline"
              size="sm"
              onClick={swapTokens}
              className="rounded-full p-2"
            >
              <ArrowUpDown className="h-4 w-4" />
            </Button>
          </div>

          {/* To Token */}
          <div className="space-y-2">
            <label
              htmlFor="to-token-select"
              className="text-sm font-medium text-muted-foreground"
            >
              To
            </label>
            <div className="flex gap-2">
              <Select
                value={toToken.symbol}
                onValueChange={(value) => {
                  const token = POPULAR_TOKENS.find((t) => t.symbol === value);
                  if (token) setToToken(token);
                }}
              >
                <SelectTrigger id="to-token-select" className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {POPULAR_TOKENS.map((token) => (
                    <SelectItem key={token.symbol} value={token.symbol}>
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-4 h-4 rounded-full ${token.color} flex items-center justify-center text-xs text-white`}
                        >
                          {token.logo}
                        </div>
                        {token.symbol}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                id="to-amount-input"
                type="number"
                placeholder="0.0"
                value={toAmount}
                readOnly
                className="flex-1"
              />
            </div>
            <div className="text-xs text-muted-foreground">
              Balance: {getTokenBalance(toToken.symbol)}
            </div>
          </div>

          {/* Quote Details */}
          {quote && (
            <div className="space-y-2 p-3 bg-muted/50 rounded-lg">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Exchange Rate</span>
                <span>
                  1 {fromToken.symbol} = {quote.exchangeRate.toFixed(6)}{' '}
                  {toToken.symbol}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Price Impact</span>
                <span
                  className={cx(
                    quote.priceImpact > 0.5 ? 'text-red-500' : 'text-green-500',
                  )}
                >
                  {quote.priceImpact.toFixed(2)}%
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Minimum Received</span>
                <span>
                  {quote.minimumReceived.toFixed(6)} {toToken.symbol}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Gas Estimate</span>
                <span>{quote.gasEstimate} HBAR</span>
              </div>
            </div>
          )}

          {/* Slippage Settings */}
          <div className="space-y-2">
            <label
              htmlFor="slippage-tolerance"
              className="text-sm font-medium text-muted-foreground"
            >
              Slippage Tolerance
            </label>
            <div className="flex gap-2">
              {[0.1, 0.5, 1.0].map((value) => (
                <Button
                  key={value}
                  variant={slippage === value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSlippage(value)}
                  className="flex-1"
                >
                  {value}%
                </Button>
              ))}
            </div>
          </div>

          {/* Swap Button */}
          <Button
            onClick={handleSwap}
            disabled={!fromAmount || !quote || isSwapping}
            className="w-full"
            size="lg"
          >
            {isSwapping ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Swapping...
              </>
            ) : (
              `Swap ${fromToken.symbol} for ${toToken.symbol}`
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
