'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  CHAINS,
  POPULAR_TOKENS,
  getChainConfig,
  getPopularTokens,
  CHAIN_IDS,
  DEFAULT_CHAIN,
} from '@/lib/constants';

interface ChainSelectorProps {
  onChainChange?: (chainId: number) => void;
  onTokenSelect?: (tokenAddress: string, tokenSymbol: string) => void;
}

export function ChainSelector({
  onChainChange,
  onTokenSelect,
}: ChainSelectorProps) {
  const [selectedChain, setSelectedChain] = useState<string>(DEFAULT_CHAIN);
  const [selectedToken, setSelectedToken] = useState<string>('');

  const handleChainChange = (chainKey: string) => {
    setSelectedChain(chainKey);
    setSelectedToken(''); // Reset token selection when chain changes

    const chainConfig = CHAINS[chainKey];
    if (chainConfig && onChainChange) {
      onChainChange(chainConfig.id);
    }
  };

  const handleTokenSelect = (tokenAddress: string) => {
    setSelectedToken(tokenAddress);

    const chainConfig = CHAINS[selectedChain];
    if (chainConfig) {
      const tokens = getPopularTokens(chainConfig.id);
      const token = tokens.find((t) => t.address === tokenAddress);

      if (token && onTokenSelect) {
        onTokenSelect(token.address, token.symbol);
      }
    }
  };

  const chainConfig = CHAINS[selectedChain];
  const availableTokens = chainConfig ? getPopularTokens(chainConfig.id) : [];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            🌐 Chain Selector
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">
              Select Blockchain Network
            </label>
            <Select value={selectedChain} onValueChange={handleChainChange}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a network" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(CHAINS).map(([key, chain]) => (
                  <SelectItem key={key} value={key}>
                    <div className="flex items-center gap-2">
                      <span>{chain.name}</span>
                      {chain.testnet && (
                        <Badge variant="secondary" className="text-xs">
                          Testnet
                        </Badge>
                      )}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {chainConfig && (
            <div className="p-3 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">Network Details</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Chain ID:</span>
                  <span className="font-mono">{chainConfig.id}</span>
                </div>
                <div className="flex justify-between">
                  <span>Native Currency:</span>
                  <span>{chainConfig.nativeCurrency.symbol}</span>
                </div>
                <div className="flex justify-between">
                  <span>Network:</span>
                  <span>{chainConfig.network}</span>
                </div>
                <div className="flex justify-between">
                  <span>Explorer:</span>
                  <a
                    href={chainConfig.blockExplorerUrls[0]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    View Explorer
                  </a>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {availableTokens.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              🪙 Popular Tokens
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <label className="text-sm font-medium mb-2 block">
                Select Token
              </label>
              <Select value={selectedToken} onValueChange={handleTokenSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a token" />
                </SelectTrigger>
                <SelectContent>
                  {availableTokens.map((token) => (
                    <SelectItem key={token.address} value={token.address}>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{token.symbol}</span>
                        <span className="text-muted-foreground">
                          {token.name}
                        </span>
                        {token.address ===
                          '0x0000000000000000000000000000000000000000' && (
                          <Badge variant="outline" className="text-xs">
                            Native
                          </Badge>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedToken && (
              <div className="mt-4 p-3 bg-muted rounded-lg">
                <h4 className="font-medium mb-2">Token Details</h4>
                {(() => {
                  const token = availableTokens.find(
                    (t) => t.address === selectedToken,
                  );
                  return token ? (
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span>Symbol:</span>
                        <span className="font-medium">{token.symbol}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Name:</span>
                        <span>{token.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Decimals:</span>
                        <span>{token.decimals}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Address:</span>
                        <span className="font-mono text-xs break-all">
                          {token.address}
                        </span>
                      </div>
                    </div>
                  ) : null;
                })()}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="flex gap-2">
        <Button
          onClick={() => {
            console.log('Selected Chain:', selectedChain);
            console.log('Selected Token:', selectedToken);
            console.log('Chain Config:', chainConfig);
            console.log('Available Tokens:', availableTokens);
          }}
          variant="outline"
        >
          Log Selection
        </Button>
        <Button
          onClick={() => {
            setSelectedChain(DEFAULT_CHAIN);
            setSelectedToken('');
          }}
          variant="outline"
        >
          Reset
        </Button>
      </div>
    </div>
  );
}
