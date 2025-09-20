'use client';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Copy,
  ExternalLink,
  CheckCircle,
  AlertCircle,
  Clock,
  Wallet,
  RefreshCw,
  TrendingUp,
  Coins,
  Activity,
  Sparkles,
} from 'lucide-react';
import { toast } from '@/components/toast';
import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { getDeployedTokensWithBalancesAction } from '@/app/actions/hedera';

interface DeployedToken {
  id: string;
  contractAddress: string;
  tokenName: string;
  tokenSymbol: string;
  initialSupply: string;
  decimals: string;
  network: string;
  transactionHash?: string;
  deployerAddress: string;
  createdAt: string;
  deploymentStatus: 'pending' | 'success' | 'failed';
  gasUsed?: string;
  gasPrice?: string;
}

interface TokenWithBalance {
  contractAddress: string;
  tokenName: string;
  tokenSymbol: string;
  decimals: number;
  balance: string;
  formattedBalance: string;
  network: string;
}

interface DeployedTokensListProps {
  className?: string;
  limit?: number;
}

export function DeployedTokensList({
  className,
  limit = 20,
}: DeployedTokensListProps) {
  const [tokens, setTokens] = useState<DeployedToken[]>([]);
  const [tokenBalances, setTokenBalances] = useState<TokenWithBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { address, isConnected } = useAccount();

  useEffect(() => {
    fetchDeployedTokens();
  }, [address, isConnected]);

  const fetchDeployedTokens = async () => {
    setLoading(true);
    setError(null);
    try {
      if (isConnected && address) {
        const result = await getDeployedTokensWithBalancesAction({
          walletAddress: address,
          limit,
        });
        if (result.success && result.data) {
          // result.data is TokenBalance[] from getDeployedTokensBalances
          setTokenBalances(result.data);
          // Extract token info from the balance data
          setTokens(
            result.data.map((balance) => ({
              id: balance.contractAddress, // Use contract address as ID
              contractAddress: balance.contractAddress,
              tokenName: balance.tokenName,
              tokenSymbol: balance.tokenSymbol,
              initialSupply: '0', // Not available in balance data
              decimals: balance.decimals.toString(),
              network: balance.network,
              deployerAddress: '', // Not available in balance data
              createdAt: new Date().toISOString(), // Not available in balance data
              deploymentStatus: 'success' as const,
            })),
          );
        } else {
          setError(result.error || 'Failed to fetch tokens with balances');
        }
      } else {
        const response = await fetch(
          `/api/tokens/deployed?limit=${limit}&offset=0`,
        );
        const data = await response.json();
        if (data.success) {
          setTokens(data.data);
        }
      }
    } catch (err) {
      setError('Failed to fetch deployed tokens');
      console.error('Error fetching deployed tokens:', err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      type: 'success',
      description: `${label} copied to clipboard`,
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return (
          <Badge className="bg-gradient-to-r from-green-500 to-emerald-500 text-white border-0 shadow-sm">
            <CheckCircle className="h-3 w-3 mr-1" />
            Success
          </Badge>
        );
      case 'failed':
        return (
          <Badge className="bg-gradient-to-r from-red-500 to-rose-500 text-white border-0 shadow-sm">
            <AlertCircle className="h-3 w-3 mr-1" />
            Failed
          </Badge>
        );
      case 'pending':
        return (
          <Badge className="bg-gradient-to-r from-yellow-500 to-amber-500 text-white border-0 shadow-sm">
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        );
      default:
        return (
          <Badge
            variant="outline"
            className="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
          >
            Unknown
          </Badge>
        );
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatSupply = (supply: string, decimals: string) => {
    const num = Number.parseFloat(supply);
    const decimalsNum = Number.parseInt(decimals);
    return (num / Math.pow(10, decimalsNum)).toLocaleString();
  };

  const getTokenBalance = (
    contractAddress: string,
  ): TokenWithBalance | null => {
    return (
      tokenBalances.find(
        (token) => token.contractAddress === contractAddress,
      ) || null
    );
  };

  if (loading) {
    return (
      <div className={className}>
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-4">
            <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg">
              <Coins className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
                My Deployed Tokens
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Loading your token deployments...
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-3">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded-xl" />
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24" />
                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-16" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div className="h-16 bg-gray-200 dark:bg-gray-700 rounded-lg" />
                  <div className="space-y-2">
                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={className}>
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-4">
            <div className="p-2 bg-gradient-to-r from-red-500 to-rose-600 rounded-lg">
              <AlertCircle className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
                My Deployed Tokens
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Error loading token deployments
              </p>
            </div>
          </div>
        </div>

        <Card className="border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/20">
          <CardContent className="p-8 text-center">
            <div className="flex flex-col items-center space-y-4">
              <div className="p-4 bg-red-100 dark:bg-red-900/30 rounded-full">
                <AlertCircle className="h-8 w-8 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-red-800 dark:text-red-400 mb-2">
                  Failed to Load Tokens
                </h3>
                <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
                <Button
                  onClick={fetchDeployedTokens}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Try Again
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (tokens.length === 0) {
    return (
      <div className={className}>
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-4">
            <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg">
              <Coins className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
                My Deployed Tokens
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Start your token journey
              </p>
            </div>
          </div>
        </div>

        <Card className="border-dashed border-2 border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900/50">
          <CardContent className="p-12 text-center">
            <div className="flex flex-col items-center space-y-6">
              <div className="p-6 bg-gradient-to-r from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-full">
                <Sparkles className="h-12 w-12 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-2">
                  No Tokens Deployed Yet
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-md">
                  You haven't deployed any tokens yet. Create your first token
                  to get started with the Hedera ecosystem!
                </p>
                <Button
                  onClick={() => {
                    window.location.href = '/create-token';
                  }}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg"
                >
                  <Coins className="h-4 w-4 mr-2" />
                  Create Your First Token
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className={className}>
      {/* Enhanced Header */}
      <div className="mb-8">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg">
            <Coins className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
              My Deployed Tokens
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Manage and monitor your token deployments ({tokens.length} tokens)
            </p>
          </div>
        </div>

        {/* Status Bar */}
        <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 rounded-xl border border-blue-200 dark:border-blue-800">
          <div className="flex items-center space-x-4">
            {isConnected ? (
              <>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-sm font-medium text-green-700 dark:text-green-400">
                    Wallet Connected
                  </span>
                </div>
                <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
                  <Activity className="h-4 w-4" />
                  <span>Real-time balances</span>
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-gray-400 rounded-full" />
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Connect wallet to view balances
                </span>
              </div>
            )}
          </div>

          <Button
            onClick={fetchDeployedTokens}
            disabled={loading}
            variant="outline"
            size="sm"
            className="hover:bg-blue-50 dark:hover:bg-blue-950/20"
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`}
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Token Cards Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {tokens.map((token, index) => (
          <Card
            key={token.id}
            className="group hover:shadow-lg transition-all duration-300 border-0 bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-md hover:shadow-xl"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                    <span className="text-white font-bold text-lg">
                      {token.tokenSymbol.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {token.tokenName}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                      {token.tokenSymbol}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {getStatusIcon(token.deploymentStatus)}
                  {getStatusBadge(token.deploymentStatus)}
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {/* Balance Section */}
              <div className="mb-4 p-4 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-950/20 dark:to-blue-950/20 rounded-lg border border-green-200 dark:border-green-800">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="h-5 w-5 text-green-600" />
                    <span className="font-semibold text-green-800 dark:text-green-400">
                      Current Balance
                    </span>
                  </div>
                  {isConnected && (
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  )}
                </div>
                <div className="mt-2">
                  {(() => {
                    const balance = getTokenBalance(token.contractAddress);
                    if (!isConnected) {
                      return (
                        <div className="flex items-center space-x-2 text-gray-500">
                          <Wallet className="h-4 w-4" />
                          <span>Connect wallet to see balance</span>
                        </div>
                      );
                    }
                    if (!balance) {
                      return (
                        <div className="flex items-center space-x-2 text-gray-500">
                          <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
                          <span>Loading balance...</span>
                        </div>
                      );
                    }
                    return (
                      <div className="flex items-center space-x-2">
                        <span className="text-2xl font-bold text-green-600 dark:text-green-400">
                          {Number.parseFloat(
                            balance.formattedBalance,
                          ).toLocaleString()}
                        </span>
                        <span className="text-lg font-semibold text-gray-600 dark:text-gray-400">
                          {token.tokenSymbol}
                        </span>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Token Details */}
              <div className="space-y-3">
                <div>
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    Contract Address
                  </span>
                  <div className="flex items-center space-x-2 mt-1">
                    <code className="flex-1 bg-gray-100 dark:bg-gray-800 px-3 py-2 rounded-lg text-xs font-mono border">
                      {token.contractAddress.slice(0, 10)}...
                      {token.contractAddress.slice(-8)}
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        copyToClipboard(
                          token.contractAddress,
                          'Contract address',
                        )
                      }
                      className="hover:bg-blue-50 dark:hover:bg-blue-950/20"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                      Initial Supply
                    </span>
                    <div className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
                      {formatSupply(token.initialSupply, token.decimals)}{' '}
                      {token.tokenSymbol}
                    </div>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                      Network
                    </span>
                    <div className="mt-1">
                      <Badge
                        variant="outline"
                        className="bg-blue-50 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400"
                      >
                        {token.network}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div>
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    Deployed
                  </span>
                  <div className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                    {formatDate(token.createdAt)}
                  </div>
                </div>
              </div>

              {/* Transaction Hash & Actions */}
              {token.transactionHash && (
                <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        Transaction
                      </span>
                      <div className="flex items-center space-x-2 mt-1">
                        <code className="bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-lg text-xs font-mono border">
                          {token.transactionHash.slice(0, 10)}...
                          {token.transactionHash.slice(-8)}
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            copyToClipboard(
                              token.transactionHash || '',
                              'Transaction hash',
                            )
                          }
                          className="hover:bg-blue-50 dark:hover:bg-blue-950/20"
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        window.open(
                          `https://hashscan.io/${token.network}/transaction/${token.transactionHash}`,
                          '_blank',
                        )
                      }
                      className="hover:bg-blue-50 dark:hover:bg-blue-950/20"
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      View
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
