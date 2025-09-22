'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Coins,
  ExternalLink,
  Copy,
  CheckCircle,
  AlertCircle,
  Hash,
  Wallet,
  Settings,
  Loader2,
} from 'lucide-react';
import { toast } from '@/components/toast';
import { useState } from 'react';
import { useAccount } from 'wagmi';
import { deployGenericERC20Token } from '@/lib/token-deployment';
import { saveTokenDeploymentAction } from '@/app/actions/hedera';

interface TokenCreationResultProps {
  success: boolean;
  requiresFrontend?: boolean;
  tokenConfig?: {
    name: string;
    symbol: string;
    initialSupply: string;
    deployerAddress: string;
  };
  contractAddress?: string;
  transactionHash?: string;
  tokenName?: string;
  tokenSymbol?: string;
  totalSupply?: string;
  decimals?: number;
  deployer?: string;
  network?: string;
  timestamp?: string;
  hashscanUrl?: string;
  message?: string;
  error?: string;
  requiresCredentials?: boolean;
}

interface EmbeddedTokenCreationFormProps {
  tokenConfig?: {
    name: string;
    symbol: string;
    initialSupply: string;
    deployerAddress: string;
  };
}

function EmbeddedTokenCreationForm({
  tokenConfig,
}: EmbeddedTokenCreationFormProps) {
  const { address, isConnected } = useAccount();
  const [formData, setFormData] = useState({
    name: tokenConfig?.name || '',
    symbol: tokenConfig?.symbol || '',
    initialSupply: tokenConfig?.initialSupply || '1000000',
  });
  const [isDeploying, setIsDeploying] = useState(false);
  const [deploymentResult, setDeploymentResult] = useState<any>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Token name is required';
    } else if (formData.name.length < 2) {
      newErrors.name = 'Token name must be at least 2 characters';
    } else if (formData.name.length > 50) {
      newErrors.name = 'Token name must be less than 50 characters';
    }

    if (!formData.symbol.trim()) {
      newErrors.symbol = 'Token symbol is required';
    } else if (formData.symbol.length < 2) {
      newErrors.symbol = 'Token symbol must be at least 2 characters';
    } else if (formData.symbol.length > 10) {
      newErrors.symbol = 'Token symbol must be less than 10 characters';
    } else if (!/^[A-Z0-9]+$/.test(formData.symbol)) {
      newErrors.symbol =
        'Token symbol must contain only uppercase letters and numbers';
    }

    if (!formData.initialSupply.trim()) {
      newErrors.initialSupply = 'Initial supply is required';
    } else {
      const supply = Number.parseFloat(formData.initialSupply);
      if (Number.isNaN(supply) || supply <= 0) {
        newErrors.initialSupply = 'Initial supply must be a positive number';
      } else if (supply > 1000000000) {
        newErrors.initialSupply =
          'Initial supply cannot exceed 1 billion tokens';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleDeploy = async () => {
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
        description: 'Please fix the form errors before deploying',
      });
      return;
    }

    setIsDeploying(true);
    try {
      // Deploy the token first
      const result = await deployGenericERC20Token({
        name: formData.name,
        symbol: formData.symbol,
        initialSupply: formData.initialSupply,
        deployerAddress: address,
      });

      // Only save to database AFTER successful deployment
      const saveResult = await saveTokenDeploymentAction({
        contractAddress: result.contractAddress,
        tokenName: formData.name,
        tokenSymbol: formData.symbol,
        initialSupply: formData.initialSupply,
        decimals: '18',
        network: 'hedera-testnet',
        deployerAddress: address,
        deploymentStatus: 'success',
        transactionHash: result.transactionHash,
        gasUsed: '2000000', // Fixed gas limit for Hedera
      });

      if (!saveResult.success) {
        console.warn(
          'Failed to save deployment record to database:',
          saveResult.error,
        );
        // Don't throw error here as deployment was successful
      }

      setDeploymentResult(result);
      
      // Add token address to localStorage for swap component access
      const existingTokens = JSON.parse(localStorage.getItem('deployedTokens') || '[]');
      
      // Validate address format before storing
      if (result.contractAddress && 
          typeof result.contractAddress === 'string' && 
          result.contractAddress.startsWith('0x') && 
          result.contractAddress.length === 42 &&
          !existingTokens.includes(result.contractAddress)) {
        existingTokens.push(result.contractAddress);
        localStorage.setItem('deployedTokens', JSON.stringify(existingTokens));
      } else {
        console.warn('Invalid contract address format:', result.contractAddress);
      }
      
      toast({
        type: 'success',
        description: 'Token deployed successfully!',
      });
    } catch (error: any) {
      console.error('Deployment error:', error);

      toast({
        type: 'error',
        description: error.message || 'Failed to deploy token',
      });
    } finally {
      setIsDeploying(false);
    }
  };

  if (deploymentResult) {
    return (
      <Card className="w-full border-green-200 bg-green-50 dark:bg-green-950/20 dark:border-green-900">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <CheckCircle className="h-16 w-16 text-green-500" />
          </div>
          <CardTitle className="text-2xl text-green-600 dark:text-green-300">
            Token Deployed Successfully!
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center">
            <h3 className="text-xl font-semibold mb-2">
              {deploymentResult.tokenName}
            </h3>
            <Badge variant="secondary" className="text-lg px-3 py-1">
              {deploymentResult.tokenSymbol}
            </Badge>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  Contract Address
                </Label>
                <div className="flex items-center gap-2 mt-1">
                  <code className="text-sm bg-muted px-2 py-1 rounded flex-1 truncate">
                    {deploymentResult.contractAddress}
                  </code>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        deploymentResult.contractAddress,
                      );
                      toast({
                        type: 'success',
                        description: 'Contract address copied to clipboard',
                      });
                    }}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  Transaction Hash
                </Label>
                <div className="flex items-center gap-2 mt-1">
                  <code className="text-sm bg-muted px-2 py-1 rounded flex-1 truncate">
                    {deploymentResult.transactionHash}
                  </code>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        deploymentResult.transactionHash,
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
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  Total Supply
                </Label>
                <p className="text-lg font-semibold mt-1">
                  {Number.parseFloat(
                    deploymentResult.totalSupply,
                  ).toLocaleString()}{' '}
                  {deploymentResult.tokenSymbol}
                </p>
              </div>

              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  Decimals
                </Label>
                <p className="text-lg font-semibold mt-1">
                  {deploymentResult.decimals}
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={() => {
                setDeploymentResult(null);
                setFormData({
                  name: '',
                  symbol: '',
                  initialSupply: '1000000',
                });
              }}
              variant="outline"
              className="flex-1"
            >
              Create Another Token
            </Button>
            <Button
              onClick={() =>
                window.open(
                  `https://hashscan.io/testnet/contract/${deploymentResult.contractAddress}`,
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

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Coins className="h-5 w-5" />
          Create Your Token
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {!isConnected && (
          <div className="flex items-center gap-2 p-4 bg-yellow-50 border border-yellow-200 rounded-lg dark:bg-yellow-950/20 dark:border-yellow-900">
            <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
            <span className="text-yellow-800 dark:text-yellow-200">
              Please connect your wallet to deploy a token
            </span>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <Label htmlFor="name">Token Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="e.g., My Awesome Token"
              className={errors.name ? 'border-red-500' : ''}
            />
            {errors.name && (
              <p className="text-sm text-red-500 mt-1">{errors.name}</p>
            )}
            <p className="text-sm text-muted-foreground mt-1">
              The full name of your token (2-50 characters)
            </p>
          </div>

          <div>
            <Label htmlFor="symbol">Token Symbol *</Label>
            <Input
              id="symbol"
              value={formData.symbol}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  symbol: e.target.value.toUpperCase(),
                }))
              }
              placeholder="e.g., MAT"
              className={errors.symbol ? 'border-red-500' : ''}
            />
            {errors.symbol && (
              <p className="text-sm text-red-500 mt-1">{errors.symbol}</p>
            )}
            <p className="text-sm text-muted-foreground mt-1">
              The symbol for your token (2-10 characters, uppercase letters and
              numbers only)
            </p>
          </div>

          <div>
            <Label htmlFor="initialSupply">Initial Supply *</Label>
            <Input
              id="initialSupply"
              type="number"
              value={formData.initialSupply}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  initialSupply: e.target.value,
                }))
              }
              placeholder="1000000"
              className={errors.initialSupply ? 'border-red-500' : ''}
            />
            {errors.initialSupply && (
              <p className="text-sm text-red-500 mt-1">
                {errors.initialSupply}
              </p>
            )}
            <p className="text-sm text-muted-foreground mt-1">
              The initial number of tokens to mint (maximum 1 billion)
            </p>
          </div>
        </div>

        <Button
          className="w-full"
          disabled={!isConnected || isDeploying}
          size="lg"
          onClick={handleDeploy}
        >
          {isDeploying ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Deploying Token...
            </>
          ) : (
            <>
              <Wallet className="h-4 w-4 mr-2" />
              Deploy Token
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}

export function TokenCreationResult({
  success,
  requiresFrontend,
  tokenConfig,
  contractAddress,
  transactionHash,
  tokenName,
  tokenSymbol,
  totalSupply,
  decimals,
  deployer,
  network,
  timestamp,
  hashscanUrl,
  message,
  error,
  requiresCredentials,
}: TokenCreationResultProps) {
  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      type: 'success',
      description: `${label} copied to clipboard`,
    });
  };

  const formatSupply = (supply: string, decimals: number): string => {
    const num = Number.parseFloat(supply);
    const actualSupply = num / Math.pow(10, decimals);
    return actualSupply.toLocaleString();
  };

  if (requiresFrontend) {
    return <EmbeddedTokenCreationForm tokenConfig={tokenConfig} />;
  }

  if (requiresCredentials) {
    return (
      <Card className="w-full border-orange-200 bg-orange-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-orange-700">
            <AlertCircle className="h-5 w-5" />
            Credentials Required
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-orange-700">{message}</p>

            <div className="bg-white p-4 rounded-lg border border-orange-200">
              <h4 className="font-semibold text-orange-800 mb-2">
                Required Information:
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <Hash className="h-4 w-4 text-orange-600" />
                  <span>
                    <strong>Account ID:</strong> Format: 0.0.xxxxx
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-orange-600" />
                  <span>
                    <strong>Private Key:</strong> Hex format starting with 0x
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 dark:bg-blue-950/20 dark:border-blue-900">
              <h4 className="font-semibold text-blue-800 mb-2">
                Don&apos;t have a Hedera account?
              </h4>
              <p className="text-blue-700 text-sm dark:text-blue-200">
                I can create a new Hedera account for you first, then use it to
                create your token. Just ask me to &quot;create a Hedera account&quot; and
                I&apos;ll set everything up!
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!success) {
    return (
      <Card className="w-full border-red-200 bg-red-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-700">
            <AlertCircle className="h-5 w-5" />
            Token Creation Failed
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-red-700 mb-4">{message}</p>
          {error && (
            <div className="bg-white p-3 rounded border border-red-200">
              <code className="text-xs text-red-600">{error}</code>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Success Header */}
      <Card className="w-full border-green-200 bg-green-50 dark:bg-green-950/20 dark:border-green-900">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-green-700 dark:text-green-300">
            <CheckCircle className="h-5 w-5 text-green-700 dark:text-green-400" />
            Token Created Successfully!
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-green-700 dark:text-green-200">{message}</p>
        </CardContent>
      </Card>

      {/* Token Details */}
      <Card className="w-full dark:bg-neutral-900/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Coins className="h-5 w-5 text-muted-foreground" />
            Token Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Token Name:</span>
                <span className="font-semibold">{tokenName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Symbol:</span>
                <Badge variant="default" className="dark:bg-neutral-800 dark:text-neutral-100">
                  {tokenSymbol}
                </Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Decimals:</span>
                <span className="font-mono">{decimals}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Total Supply:</span>
                <span className="font-semibold">
                  {totalSupply && decimals
                    ? formatSupply(totalSupply, decimals)
                    : 'N/A'}{' '}
                  {tokenSymbol}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Network:</span>
                <Badge variant="outline">{network || 'Hedera Testnet'}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Deployer:</span>
                <span className="font-mono text-sm">{deployer}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Technical Details */}
      <Card className="w-full dark:bg-neutral-900/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-muted-foreground" />
            Technical Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Contract Address:</span>
              <div className="flex items-center gap-2">
                <code className="text-sm bg-muted px-2 py-1 rounded dark:bg-neutral-800">
                  {contractAddress}
                </code>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    copyToClipboard(contractAddress || '', 'Contract Address')
                  }
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Transaction Hash:</span>
              <div className="flex items-center gap-2">
                <code className="text-sm bg-muted px-2 py-1 rounded dark:bg-neutral-800">
                  {transactionHash}
                </code>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    copyToClipboard(transactionHash || '', 'Transaction Hash')
                  }
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <Card className="w-full dark:bg-neutral-900/40">
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            {hashscanUrl && (
              <Button
                variant="default"
                onClick={() => window.open(hashscanUrl, '_blank')}
                className="flex items-center gap-2"
              >
                <ExternalLink className="h-4 w-4" />
                View on HashScan
              </Button>
            )}

            <Button
              variant="outline"
              onClick={() => {
                const summary = `Token: ${tokenName} (${tokenSymbol})
Contract Address: ${contractAddress}
Transaction Hash: ${transactionHash}
Total Supply: ${totalSupply && decimals ? formatSupply(totalSupply, decimals) : 'N/A'} ${tokenSymbol}
Decimals: ${decimals}
Deployer: ${deployer}
Network: ${network || 'Hedera Testnet'}
${hashscanUrl ? `View: ${hashscanUrl}` : ''}`;
                copyToClipboard(summary, 'Token summary');
              }}
              className="flex items-center gap-2"
            >
              <Copy className="h-4 w-4" />
              Copy Summary
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
