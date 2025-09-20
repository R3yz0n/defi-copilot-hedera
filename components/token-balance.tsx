'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RefreshCw, TrendingUp, TrendingDown, Wallet } from 'lucide-react';
import { useAccount } from 'wagmi';
import { toast } from '@/components/toast';
import cx from 'classnames';

// Popular tokens configuration
const POPULAR_TOKENS = [
  {
    symbol: 'HBAR',
    name: 'Hedera Hashgraph',
    address: '0x0000000000000000000000000000000000000000',
    decimals: 18,
    logo: '₪',
    color: 'bg-purple-500',
    price: 0.05, // Mock price in USD
  },
  {
    symbol: 'USDC',
    name: 'USD Coin',
    address: '0x1234567890123456789012345678901234567890',
    decimals: 6,
    logo: '$',
    color: 'bg-blue-500',
    price: 1.0,
  },
  {
    symbol: 'USDT',
    name: 'Tether USD',
    address: '0x2345678901234567890123456789012345678901',
    decimals: 6,
    logo: '₮',
    color: 'bg-green-500',
    price: 1.0,
  },
  {
    symbol: 'DAI',
    name: 'Dai Stablecoin',
    address: '0x3456789012345678901234567890123456789012',
    decimals: 18,
    logo: '◈',
    color: 'bg-yellow-500',
    price: 1.0,
  },
  {
    symbol: 'WETH',
    name: 'Wrapped Ethereum',
    address: '0x4567890123456789012345678901234567890123',
    decimals: 18,
    logo: 'Ξ',
    color: 'bg-indigo-500',
    price: 2500.0,
  },
];

interface TokenBalance {
  symbol: string;
  name: string;
  balance: number;
  balanceFormatted: string;
  usdValue: number;
  priceChange24h: number;
  logo: string;
  color: string;
}

interface TokenBalanceCardProps {
  className?: string;
  showAllTokens?: boolean;
  maxTokens?: number;
}

export function TokenBalanceCard({
  className,
  showAllTokens = false,
  maxTokens = 3,
}: TokenBalanceCardProps) {
  const { address, isConnected } = useAccount();
  const [balances, setBalances] = useState<TokenBalance[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [totalValue, setTotalValue] = useState(0);

  // Fetch token balances
  const fetchBalances = async () => {
    if (!isConnected || !address) return;

    setIsLoading(true);
    try {
      // Simulate fetching balances for each token with deterministic values
      const mockBalances: TokenBalance[] = POPULAR_TOKENS.map(
        (token, index) => {
          // Use token symbol as seed for deterministic values
          const seed = token.symbol.charCodeAt(0) + index;
          const balance = (seed % 1000) + 100; // Balance between 100-1099
          const usdValue = balance * token.price;
          const priceChange24h = ((seed % 100) - 50) / 10; // -5% to +4.9%

          return {
            symbol: token.symbol,
            name: token.name,
            balance,
            balanceFormatted: balance.toFixed(6),
            usdValue,
            priceChange24h,
            logo: token.logo,
            color: token.color,
          };
        },
      );

      setBalances(mockBalances);

      // Calculate total portfolio value
      const total = mockBalances.reduce(
        (sum, token) => sum + token.usdValue,
        0,
      );
      setTotalValue(total);
    } catch (error) {
      toast({
        type: 'error',
        description: 'Failed to fetch token balances',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Load balances on mount
  useEffect(() => {
    if (isConnected) {
      fetchBalances();
    }
  }, [isConnected, address]);

  if (!isConnected) {
    return (
      <Card className={cx('w-full', className)}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="size-5" />
            Token Balances
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Wallet className="size-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">
              Connect your wallet to view token balances
            </p>
            <appkit-button />
          </div>
        </CardContent>
      </Card>
    );
  }

  const displayBalances = showAllTokens
    ? balances
    : balances.slice(0, maxTokens);

  return (
    <Card className={cx('w-full', className)}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Wallet className="size-5" />
            Token Balances
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={fetchBalances}
            disabled={isLoading}
          >
            <RefreshCw
              className={`size-4 ${isLoading ? 'animate-spin' : ''}`}
            />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Total Portfolio Value */}
        <div className="text-center p-4 bg-gradient-to-r from-purple-500/10 to-indigo-500/10 rounded-lg">
          <div className="text-2xl font-bold">${totalValue.toFixed(2)}</div>
          <div className="text-sm text-muted-foreground">
            Total Portfolio Value
          </div>
        </div>

        {/* Token Balances */}
        <div className="space-y-3">
          {displayBalances.map((balance) => (
            <div
              key={balance.symbol}
              className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted/70 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`size-10 rounded-full ${balance.color} flex items-center justify-center text-white font-bold`}
                >
                  {balance.logo}
                </div>
                <div>
                  <div className="font-medium">{balance.symbol}</div>
                  <div className="text-sm text-muted-foreground">
                    {balance.name}
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div className="font-medium">{balance.balanceFormatted}</div>
                <div className="text-sm text-muted-foreground">
                  ${balance.usdValue.toFixed(2)}
                </div>
                <div
                  className={cx(
                    'text-xs flex items-center gap-1',
                    balance.priceChange24h >= 0
                      ? 'text-green-500'
                      : 'text-red-500',
                  )}
                >
                  {balance.priceChange24h >= 0 ? (
                    <TrendingUp className="size-3" />
                  ) : (
                    <TrendingDown className="size-3" />
                  )}
                  {Math.abs(balance.priceChange24h).toFixed(2)}%
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Show More Button */}
        {!showAllTokens && balances.length > maxTokens && (
          <Button variant="outline" className="w-full">
            View All Tokens ({balances.length})
          </Button>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-4">
            <RefreshCw className="size-6 mx-auto animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground mt-2">
              Loading balances...
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Compact version for smaller spaces
export function TokenBalanceCompact({ className }: { className?: string }) {
  const { address, isConnected } = useAccount();
  const [balances, setBalances] = useState<TokenBalance[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchBalances = async () => {
    if (!isConnected || !address) return;

    setIsLoading(true);
    try {
      const mockBalances: TokenBalance[] = POPULAR_TOKENS.slice(0, 3).map(
        (token, index) => {
          // Use token symbol as seed for deterministic values
          const seed = token.symbol.charCodeAt(0) + index;
          const balance = (seed % 1000) + 100; // Balance between 100-1099
          const usdValue = balance * token.price;

          return {
            symbol: token.symbol,
            name: token.name,
            balance,
            balanceFormatted: balance.toFixed(2),
            usdValue,
            priceChange24h: 0,
            logo: token.logo,
            color: token.color,
          };
        },
      );

      setBalances(mockBalances);
    } catch (error) {
      console.error('Error fetching balances:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isConnected) {
      fetchBalances();
    }
  }, [isConnected, address]);

  if (!isConnected) {
    return (
      <div className={cx('flex items-center gap-2', className)}>
        <Wallet className="size-4 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Connect wallet</span>
      </div>
    );
  }

  return (
    <div className={cx('flex items-center gap-4', className)}>
      {balances.map((balance) => (
        <div key={balance.symbol} className="flex items-center gap-2">
          <div
            className={`size-6 rounded-full ${balance.color} flex items-center justify-center text-xs text-white font-bold`}
          >
            {balance.logo}
          </div>
          <div className="text-sm">
            <div className="font-medium">{balance.balanceFormatted}</div>
            <div className="text-xs text-muted-foreground">
              {balance.symbol}
            </div>
          </div>
        </div>
      ))}
      {isLoading && (
        <RefreshCw className="size-4 animate-spin text-muted-foreground" />
      )}
    </div>
  );
}
