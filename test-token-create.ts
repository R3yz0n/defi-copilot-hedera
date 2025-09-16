import {
  createHederaToken,
  queryTokenBalance,
} from './lib/hedera/create-token';

// Test token creation with custom parameters
async function testTokenCreation() {
  try {
    console.log('🚀 Starting token creation test...\n');
    console.log('Using credentials from .env.local:');
    console.log('Operator ID:', process.env.OPERATOR_ID);
    console.log(
      'Operator Key:',
      process.env.OPERATOR_KEY ? '✅ Set' : '❌ Not set',
    );
    console.log('\n-----------------------------------\n');

    // Create a test token with custom parameters
    const tokenConfig = {
      tokenName: 'Test Token',
      tokenSymbol: 'TEST',
      decimals: 8,
      initialSupply: 1_000_000,
      maxSupply: 10_000_000,
      memo: 'Test token created via Next.js module',
    };

    console.log('📝 Token Configuration:');
    console.log('  Name:', tokenConfig.tokenName);
    console.log('  Symbol:', tokenConfig.tokenSymbol);
    console.log('  Decimals:', tokenConfig.decimals);
    console.log(
      '  Initial Supply:',
      tokenConfig.initialSupply.toLocaleString(),
    );
    console.log('  Max Supply:', tokenConfig.maxSupply.toLocaleString());
    console.log('  Memo:', tokenConfig.memo);
    console.log('\n-----------------------------------\n');

    console.log('⏳ Creating token on Hedera testnet...\n');

    const result = await createHederaToken(tokenConfig);

    console.log('✅ Token created successfully!\n');
    console.log('📊 Token Details:');
    console.log('  Token ID:', result.tokenId);
    console.log('  Token Name:', result.tokenName);
    console.log('  Token Symbol:', result.tokenSymbol);
    console.log('  Decimals:', result.decimals);
    console.log('  Initial Supply:', result.initialSupply.toLocaleString());
    console.log('  Max Supply:', result.maxSupply.toLocaleString());
    console.log('  Treasury Account:', result.treasuryAccountId);
    console.log('  Admin Key:', `${result.adminKey.substring(0, 20)}...`);
    console.log('  Supply Key:', `${result.supplyKey.substring(0, 20)}...`);

    console.log('\n-----------------------------------\n');
    console.log('⏳ Waiting 5 seconds for Mirror Node to update...\n');
    await new Promise((resolve) => setTimeout(resolve, 5000));

    // Query the balance
    console.log('🔍 Querying token balance from Mirror Node...\n');
    const balance = await queryTokenBalance(
      result.tokenId,
      result.treasuryAccountId,
    );

    if (balance) {
      console.log('💰 Treasury Balance:');
      console.log(
        `  ${balance.balance.toLocaleString()} ${result.tokenSymbol}`,
      );

      // Calculate the actual token amount considering decimals
      const actualAmount = balance.balance / Math.pow(10, result.decimals);
      console.log(
        `  (${actualAmount.toLocaleString()} actual ${result.tokenSymbol} with ${result.decimals} decimals)`,
      );
    } else {
      console.log(
        '⚠️ Balance not yet available in Mirror Node. Try again in a few seconds.',
      );
    }

    console.log('\n-----------------------------------\n');
    console.log('🎉 Token creation test completed successfully!');
    console.log('\n📌 You can view your token on HashScan:');
    console.log(`   https://hashscan.io/testnet/token/${result.tokenId}`);

    return result;
  } catch (error) {
    console.error('\n❌ Token creation failed:');
    console.error('Error:', error);

    if (error instanceof Error) {
      if (
        error.message.includes('OPERATOR_ID') ||
        error.message.includes('OPERATOR_KEY')
      ) {
        console.error('\n💡 Tip: Make sure your .env.local file contains:');
        console.error('   OPERATOR_ID=0.0.YOUR_ACCOUNT_ID');
        console.error('   OPERATOR_KEY=0xYOUR_PRIVATE_KEY_IN_HEX');
      } else if (error.message.includes('INSUFFICIENT_PAYER_BALANCE')) {
        console.error(
          '\n💡 Tip: Your account may not have enough HBAR to create a token.',
        );
        console.error(
          '   You need at least 1 HBAR for token creation on testnet.',
        );
      }
    }

    throw error;
  }
}

// Load environment variables and run the test
if (typeof require !== 'undefined' && require.main === module) {
  require('dotenv').config({ path: '.env.local' });

  testTokenCreation()
    .then(() => {
      console.log('\n✅ Test completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Test failed:', error);
      process.exit(1);
    });
}

export { testTokenCreation };
