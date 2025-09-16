// Test script to verify token creation action works
import { createHederaTokenAction } from './app/actions/hedera';

async function testTokenAction() {
  console.log('🧪 Testing Hedera Token Creation Action...\n');

  // Load environment variables
  require('dotenv').config({ path: '.env.local' });

  const tokenConfig = {
    tokenName: 'Action Test Token',
    tokenSymbol: 'ATT',
    decimals: 4,
    initialSupply: 50000,
    maxSupply: 500000,
    memo: 'Testing token creation via server action',
  };

  console.log('📝 Token Configuration:');
  console.log(JSON.stringify(tokenConfig, null, 2));
  console.log('\n⏳ Creating token...\n');

  try {
    const result = await createHederaTokenAction(tokenConfig);

    if (result.success && result.data) {
      console.log('✅ Token created successfully!\n');
      console.log('Result:', JSON.stringify(result.data, null, 2));
      console.log('\n🔗 View on HashScan:');
      console.log(
        `   https://hashscan.io/testnet/token/${result.data.tokenId}`,
      );
    } else {
      console.error('❌ Failed to create token:', result.error);
    }
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

// Run the test
testTokenAction()
  .then(() => {
    console.log('\n✅ Test completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Test failed:', error);
    process.exit(1);
  });
