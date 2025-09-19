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

      // Return a message indicating the user should use the frontend form
      return {
        success: false,
        requiresFrontend: true,
        message: `To create your token "${name}" (${symbol}), please use the token creation form. I'll guide you through the process:

1. **Token Name**: ${name}
2. **Token Symbol**: ${symbol}
3. **Initial Supply**: ${initialSupply} tokens
4. **Deployer**: ${deployerAddress}

Please navigate to the token creation page or use the frontend form to complete the deployment. The form will handle wallet connection and transaction signing automatically.`,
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
