'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Loader2,
  Coins,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Copy,
  Wallet,
} from 'lucide-react';
import { useAccount } from 'wagmi';
import { toast } from '@/components/toast';
import { deployGenericERC20Token } from '@/lib/token-deployment';
import { saveTokenDeploymentAction } from '@/app/actions/hedera';

interface TokenFormData {
  name: string;
  symbol: string;
  initialSupply: string;
  description?: string;
}

interface DeploymentResult {
  contractAddress: string;
  transactionHash: string;
  tokenName: string;
  tokenSymbol: string;
  totalSupply: string;
  decimals: number;
  deployer: string;
  network: string;
  timestamp: string;
}

export function CreateTokenForm() {
  const { address, isConnected } = useAccount();
  const [formData, setFormData] = useState<TokenFormData>({
    name: '',
    symbol: '',
    initialSupply: '1000000',
    description: '',
  });
  const [isDeploying, setIsDeploying] = useState(false);
  const [deploymentResult, setDeploymentResult] =
    useState<DeploymentResult | null>(null);
  const [errors, setErrors] = useState<Partial<TokenFormData>>({});

  const validateForm = (): boolean => {
    const newErrors: Partial<TokenFormData> = {};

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

  const handleInputChange = (field: keyof TokenFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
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

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      type: 'success',
      description: `${label} copied to clipboard`,
    });
  };

  const formatSupply = (supply: string, decimals: number): string => {
    const num = Number.parseFloat(supply);
    return num.toLocaleString();
  };

  if (deploymentResult) {
    return (
      <Card className="w-full">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <CheckCircle className="h-16 w-16 text-green-500" />
          </div>
          <CardTitle className="text-2xl text-green-600">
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

          <Separator />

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
                    onClick={() =>
                      copyToClipboard(
                        deploymentResult.contractAddress,
                        'Contract address',
                      )
                    }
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
                    onClick={() =>
                      copyToClipboard(
                        deploymentResult.transactionHash,
                        'Transaction hash',
                      )
                    }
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
                  {formatSupply(
                    deploymentResult.totalSupply,
                    deploymentResult.decimals,
                  )}{' '}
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

            <div>
              <Label className="text-sm font-medium text-muted-foreground">
                Deployer
              </Label>
              <p className="text-sm mt-1 font-mono">
                {deploymentResult.deployer}
              </p>
            </div>

            <div>
              <Label className="text-sm font-medium text-muted-foreground">
                Network
              </Label>
              <p className="text-sm mt-1 capitalize">
                {deploymentResult.network}
              </p>
            </div>
          </div>

          <Separator />

          <div className="flex gap-3">
            <Button
              onClick={() => {
                setDeploymentResult(null);
                setFormData({
                  name: '',
                  symbol: '',
                  initialSupply: '1000000',
                  description: '',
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
          Token Configuration
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {!isConnected && (
          <div className="flex items-center gap-2 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <AlertCircle className="h-5 w-5 text-yellow-600" />
            <span className="text-yellow-800">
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
              onChange={(e) => handleInputChange('name', e.target.value)}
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
                handleInputChange('symbol', e.target.value.toUpperCase())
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
                handleInputChange('initialSupply', e.target.value)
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

          <div>
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder="Describe your token's purpose and use case..."
              rows={3}
            />
            <p className="text-sm text-muted-foreground mt-1">
              Optional description of your token
            </p>
          </div>
        </div>

        <Separator />

        <div className="space-y-4">
          <h3 className="font-semibold">Deployment Summary</h3>
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Token Name:</span>
              <span className="font-medium">
                {formData.name || 'Not specified'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Symbol:</span>
              <span className="font-medium">
                {formData.symbol || 'Not specified'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">
                Initial Supply:
              </span>
              <span className="font-medium">
                {formData.initialSupply
                  ? formatSupply(formData.initialSupply, 18)
                  : 'Not specified'}{' '}
                tokens
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Decimals:</span>
              <span className="font-medium">18</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Network:</span>
              <span className="font-medium">Hedera Testnet</span>
            </div>
          </div>
        </div>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              className="w-full"
              disabled={!isConnected || isDeploying}
              size="lg"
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
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm Token Deployment</AlertDialogTitle>
              <AlertDialogDescription>
                You are about to deploy a new ERC-20 token with the following
                configuration:
                <br />
                <br />
                <strong>Name:</strong> {formData.name}
                <br />
                <strong>Symbol:</strong> {formData.symbol}
                <br />
                <strong>Initial Supply:</strong>{' '}
                {formatSupply(formData.initialSupply, 18)} tokens
                <br />
                <strong>Network:</strong> Hedera Testnet
                <br />
                <br />
                This action will cost gas fees and cannot be undone. Are you
                sure you want to proceed?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeploy} disabled={isDeploying}>
                {isDeploying ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Deploying...
                  </>
                ) : (
                  'Deploy Token'
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
