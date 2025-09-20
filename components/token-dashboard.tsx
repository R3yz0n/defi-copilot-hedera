'use client';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  TrendingUp,
  TrendingDown,
  Activity,
  Wallet,
  Coins,
  Zap,
  Shield,
  Globe,
  Copy,
  ExternalLink,
  RefreshCw,
  BarChart3,
  PieChart,
  Target,
  Star,
  Rocket,
} from 'lucide-react';
import { useState } from 'react';

interface TokenData {
  name: string;
  symbol: string;
  contractAddress: string;
  balance: string;
  network: string;
  hasBalance: boolean;
  decimals: number;
}

interface DashboardProps {
  tokens: TokenData[];
  walletAddress: string;
  totalTokens: number;
  tokensWithBalance: number;
  tokensWithoutBalance: number;
}

export function TokenDashboard({
  tokens,
  walletAddress,
  totalTokens,
  tokensWithBalance,
  tokensWithoutBalance,
}: DashboardProps) {
  const [selectedToken, setSelectedToken] = useState<TokenData | null>(null);

  const getNetworkIcon = (network: string) => {
    switch (network.toLowerCase()) {
      case 'hedera-testnet':
        return <Shield className="h-4 w-4 text-purple-500" />;
      case 'ethereum':
        return <Globe className="h-4 w-4 text-blue-500" />;
      default:
        return <Globe className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (hasBalance: boolean) => {
    return hasBalance ? 'text-green-500' : 'text-orange-500';
  };

  const getStatusIcon = (hasBalance: boolean) => {
    return hasBalance ? (
      <TrendingUp className="h-4 w-4 text-green-500" />
    ) : (
      <TrendingDown className="h-4 w-4 text-orange-500" />
    );
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl shadow-lg">
              <Rocket className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
                Token Dashboard
              </h1>
              <p className="text-purple-300 mt-1">
                Your DeFi Portfolio Overview
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <Badge className="bg-green-500/20 text-green-400 border-green-500/30 px-4 py-2">
              <Activity className="h-4 w-4 mr-2" />
              Live Data
            </Badge>
            <Button
              variant="outline"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card className="bg-gradient-to-br from-blue-500/20 to-blue-600/20 border-blue-500/30 backdrop-blur-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-300 text-sm font-medium">
                  Total Tokens
                </p>
                <p className="text-3xl font-bold text-white">{totalTokens}</p>
              </div>
              <div className="p-3 bg-blue-500/30 rounded-xl">
                <Coins className="h-6 w-6 text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500/20 to-green-600/20 border-green-500/30 backdrop-blur-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-300 text-sm font-medium">
                  With Balance
                </p>
                <p className="text-3xl font-bold text-white">
                  {tokensWithBalance}
                </p>
              </div>
              <div className="p-3 bg-green-500/30 rounded-xl">
                <TrendingUp className="h-6 w-6 text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500/20 to-orange-600/20 border-orange-500/30 backdrop-blur-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-300 text-sm font-medium">
                  Zero Balance
                </p>
                <p className="text-3xl font-bold text-white">
                  {tokensWithoutBalance}
                </p>
              </div>
              <div className="p-3 bg-orange-500/30 rounded-xl">
                <TrendingDown className="h-6 w-6 text-orange-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500/20 to-purple-600/20 border-purple-500/30 backdrop-blur-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-300 text-sm font-medium">
                  Success Rate
                </p>
                <p className="text-3xl font-bold text-white">
                  {totalTokens > 0
                    ? Math.round((tokensWithBalance / totalTokens) * 100)
                    : 0}
                  %
                </p>
              </div>
              <div className="p-3 bg-purple-500/30 rounded-xl">
                <Target className="h-6 w-6 text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Token List */}
        <div className="lg:col-span-2">
          <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
            <CardHeader className="border-b border-white/10">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg">
                    <BarChart3 className="h-5 w-5 text-white" />
                  </div>
                  <h2 className="text-xl font-semibold text-white">
                    Token Portfolio
                  </h2>
                </div>
                <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30">
                  {tokens.length} Assets
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-white/10">
                {tokens.map((token, index) => (
                  <button
                    type="button"
                    key={token.contractAddress}
                    className={`w-full p-6 hover:bg-white/5 transition-all duration-200 cursor-pointer text-left ${
                      selectedToken?.contractAddress === token.contractAddress
                        ? 'bg-purple-500/10 border-l-4 border-purple-500'
                        : ''
                    }`}
                    onClick={() => setSelectedToken(token)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="relative">
                          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                            <span className="text-white font-bold text-lg">
                              {token.symbol.charAt(0)}
                            </span>
                          </div>
                          {token.hasBalance && (
                            <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-slate-900">
                              <div className="w-full h-full bg-green-400 rounded-full animate-pulse" />
                            </div>
                          )}
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-white">
                            {token.name}
                          </h3>
                          <p className="text-purple-300 text-sm">
                            {token.symbol}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-4">
                        <div className="text-right">
                          <p className="text-white font-semibold">
                            {Number.parseFloat(token.balance).toLocaleString()}{' '}
                            {token.symbol}
                          </p>
                          <div className="flex items-center space-x-2">
                            {getStatusIcon(token.hasBalance)}
                            <span
                              className={`text-sm ${getStatusColor(token.hasBalance)}`}
                            >
                              {token.hasBalance ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {getNetworkIcon(token.network)}
                          <span className="text-purple-300 text-sm">
                            {token.network}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Token Details Sidebar */}
        <div>
          <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
            <CardHeader className="border-b border-white/10">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gradient-to-r from-pink-500 to-purple-500 rounded-lg">
                  <PieChart className="h-5 w-5 text-white" />
                </div>
                <h2 className="text-xl font-semibold text-white">
                  Token Details
                </h2>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              {selectedToken ? (
                <div className="space-y-6">
                  {/* Token Header */}
                  <div className="text-center">
                    <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                      <span className="text-white font-bold text-2xl">
                        {selectedToken.symbol.charAt(0)}
                      </span>
                    </div>
                    <h3 className="text-2xl font-bold text-white">
                      {selectedToken.name}
                    </h3>
                    <p className="text-purple-300">{selectedToken.symbol}</p>
                  </div>

                  {/* Balance */}
                  <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-xl p-4 border border-purple-500/30">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-purple-300 text-sm">
                          Current Balance
                        </p>
                        <p className="text-3xl font-bold text-white">
                          {Number.parseFloat(
                            selectedToken.balance,
                          ).toLocaleString()}
                        </p>
                        <p className="text-purple-300">
                          {selectedToken.symbol}
                        </p>
                      </div>
                      <div className="p-3 bg-purple-500/30 rounded-xl">
                        <Wallet className="h-6 w-6 text-purple-400" />
                      </div>
                    </div>
                  </div>

                  {/* Contract Address */}
                  <div>
                    <p className="text-purple-300 text-sm mb-2">
                      Contract Address
                    </p>
                    <div className="flex items-center space-x-2 bg-white/5 rounded-lg p-3 border border-white/10">
                      <code className="text-white text-sm font-mono flex-1">
                        {selectedToken.contractAddress.slice(0, 10)}...
                        {selectedToken.contractAddress.slice(-8)}
                      </code>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          copyToClipboard(selectedToken.contractAddress)
                        }
                        className="text-purple-300 hover:text-white hover:bg-purple-500/20"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Network */}
                  <div>
                    <p className="text-purple-300 text-sm mb-2">Network</p>
                    <div className="flex items-center space-x-2 bg-white/5 rounded-lg p-3 border border-white/10">
                      {getNetworkIcon(selectedToken.network)}
                      <span className="text-white">
                        {selectedToken.network}
                      </span>
                    </div>
                  </div>

                  {/* Status */}
                  <div>
                    <p className="text-purple-300 text-sm mb-2">Status</p>
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(selectedToken.hasBalance)}
                      <span
                        className={`font-semibold ${getStatusColor(selectedToken.hasBalance)}`}
                      >
                        {selectedToken.hasBalance
                          ? 'Active Token'
                          : 'Zero Balance'}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-3">
                    <Button className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white">
                      <ExternalLink className="h-4 w-4 mr-2" />
                      View on Explorer
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full border-white/20 text-white hover:bg-white/10"
                    >
                      <Zap className="h-4 w-4 mr-2" />
                      Quick Actions
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Star className="h-8 w-8 text-purple-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">
                    Select a Token
                  </h3>
                  <p className="text-purple-300">
                    Click on any token from the portfolio to view detailed
                    information
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-8 text-center">
        <p className="text-purple-300 text-sm">
          Powered by Hedera • Real-time blockchain data • Secure & Decentralized
        </p>
      </div>
    </div>
  );
}
