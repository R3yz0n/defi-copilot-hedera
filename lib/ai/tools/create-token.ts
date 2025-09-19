import { tool } from 'ai';
import { z } from 'zod';

export const createToken = tool({
  description:
    'Create a new ERC-20 token on Hedera testnet. This tool creates a GenericERC20 contract and requires the user to have their wallet connected. Use this when users want to create a TOKEN/COIN/ASSET.',
  inputSchema: z.object({
    name: z.string().describe('The name of the token').default('Demo Token'),
    symbol: z.string().describe('The symbol of the token').default('DEMO'),
    initialSupply: z
      .string()
      .describe('Initial supply of tokens to mint (as string)')
      .default('1000000'),
    deployerAddress: z
      .string()
      .describe(
        'The wallet address of the deployer (must be connected wallet)',
      ),
  }),
  execute: async ({ name, symbol, initialSupply, deployerAddress }) => {
    try {
      console.log('🚀 Creating new ERC-20 token...');
      console.log('Token Name:', name);
      console.log('Token Symbol:', symbol);
      console.log('Initial Supply:', initialSupply);
      console.log('Deployer Address:', deployerAddress);

      // Return the embedded form configuration
      return {
        success: true,
        requiresFrontend: true,
        message: `I've prepared your token creation form with the following configuration:`,
        tokenConfig: {
          name,
          symbol,
          initialSupply,
          deployerAddress,
        },
      };
    } catch (error: any) {
      console.error('❌ Error in createToken tool:', error);

      return {
        success: false,
        error: error.message || 'Failed to create token',
        message: `Sorry, I couldn't process your token creation request. Please try using the token creation form directly.`,
      };
    }
  },
});
