import { tool } from 'ai';
import { z } from 'zod';
import { createPublicClient, http } from 'viem';
import { hederaTestnet } from '@reown/appkit/networks';

export const getWalletBalance = tool({
  description: 'Get the native token balance of a wallet address',
  inputSchema: z.object({
    address: z.string().describe('The wallet address to check balance for'),
  }),
  execute: async ({ address }) => {
    try {
      // Create a public client for Hedera testnet
      const publicClient = createPublicClient({
        chain: hederaTestnet,
        transport: http(),
      });

      // Get the balance
      const balance = await publicClient.getBalance({
        address: address as `0x${string}`,
      });

      // Convert from wei to HBAR (Hedera uses 18 decimals)
      const balanceInHBAR = Number(balance) / Math.pow(10, 18);

      return {
        address,
        balance: balanceInHBAR,
        balanceWei: balance.toString(),
        currency: 'HBAR',
        network: 'Hedera Testnet',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error fetching wallet balance:', error);
      return {
        address,
        balance: 0,
        balanceWei: '0',
        currency: 'HBAR',
        network: 'Hedera Testnet',
        error: 'Failed to fetch balance',
        timestamp: new Date().toISOString(),
      };
    }
  },
});
