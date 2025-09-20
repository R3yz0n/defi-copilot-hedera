import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import {
  checkTokenApproval,
  getTokenAllowance,
  checkInfiniteApproval,
} from '@/lib/metamask-liquidity';

interface UseTokenApprovalParams {
  tokenAddress: string;
  spenderAddress: string;
  requiredAmount: string;
  chainId?: number;
  enabled?: boolean;
}

interface TokenApprovalState {
  hasApproval: boolean;
  currentAllowance: string;
  isInfinite: boolean;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useTokenApproval({
  tokenAddress,
  spenderAddress,
  requiredAmount,
  chainId = 296, // Hedera Testnet
  enabled = true,
}: UseTokenApprovalParams): TokenApprovalState {
  const { address, isConnected } = useAccount();
  const [hasApproval, setHasApproval] = useState(false);
  const [currentAllowance, setCurrentAllowance] = useState('0');
  const [isInfinite, setIsInfinite] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkApproval = async () => {
    if (
      !enabled ||
      !isConnected ||
      !address ||
      !tokenAddress ||
      !spenderAddress
    ) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Check if token has sufficient approval
      const approvalCheck = await checkTokenApproval({
        tokenAddress,
        ownerAddress: address,
        spenderAddress,
        requiredAmount,
        chainId,
      });

      // Get current allowance
      const allowance = await getTokenAllowance({
        tokenAddress,
        ownerAddress: address,
        spenderAddress,
        chainId,
      });

      // Check if it's infinite approval
      const infinite = await checkInfiniteApproval({
        tokenAddress,
        ownerAddress: address,
        spenderAddress,
        chainId,
      });

      setHasApproval(approvalCheck.hasApproval);
      setCurrentAllowance(allowance);
      setIsInfinite(infinite);
    } catch (err: any) {
      setError(err.message || 'Failed to check approval');
      setHasApproval(false);
      setCurrentAllowance('0');
      setIsInfinite(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Check approval on mount and when dependencies change
  useEffect(() => {
    checkApproval();
  }, [
    tokenAddress,
    spenderAddress,
    requiredAmount,
    chainId,
    enabled,
    address,
    isConnected,
  ]);

  return {
    hasApproval,
    currentAllowance,
    isInfinite,
    isLoading,
    error,
    refetch: checkApproval,
  };
}

// Hook for checking multiple token approvals
export function useMultipleTokenApprovals({
  tokens,
  spenderAddress,
  chainId = 296,
  enabled = true,
}: {
  tokens: Array<{
    address: string;
    symbol: string;
    requiredAmount: string;
  }>;
  spenderAddress: string;
  chainId?: number;
  enabled?: boolean;
}) {
  const { address, isConnected } = useAccount();
  const [results, setResults] = useState<
    Array<{
      tokenAddress: string;
      symbol: string;
      hasApproval: boolean;
      currentAllowance: string;
      requiredAmount: string;
    }>
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkApprovals = async () => {
    if (
      !enabled ||
      !isConnected ||
      !address ||
      !spenderAddress ||
      tokens.length === 0
    ) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const { checkMultipleTokenApprovals } = await import(
        '@/lib/metamask-liquidity'
      );

      const approvalResults = await checkMultipleTokenApprovals({
        tokens,
        ownerAddress: address,
        spenderAddress,
        chainId,
      });

      setResults(approvalResults);
    } catch (err: any) {
      setError(err.message || 'Failed to check approvals');
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkApprovals();
  }, [tokens, spenderAddress, chainId, enabled, address, isConnected]);

  return {
    results,
    isLoading,
    error,
    refetch: checkApprovals,
  };
}
