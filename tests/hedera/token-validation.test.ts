// Test script to verify token creation with custom credentials and validation
import { createHederaToken } from '@/lib/hedera/create-token';

async function testTokenWithValidation() {
  console.log('🧪 Testing Token Creation with Account Validation...\n');

  // Test Case 1: Without credentials (should fail with CREDENTIALS_REQUIRED)
  console.log('═══════════════════════════════════════════════════════════');
  console.log('Test 1: Without credentials (should fail)');
  console.log('═══════════════════════════════════════════════════════════\n');

  try {
    await createHederaToken({
      tokenName: 'Test Token',
      tokenSymbol: 'TEST',
    });
  } catch (error: any) {
    console.log('✅ Expected error:', error.message);
    console.log('Error code:', error.code);
    console.log('');
  }

  // Test Case 2: With invalid account ID format
  console.log('═══════════════════════════════════════════════════════════');
  console.log('Test 2: Invalid account ID format');
  console.log('═══════════════════════════════════════════════════════════\n');

  try {
    await createHederaToken({
      tokenName: 'Test Token',
      tokenSymbol: 'TEST',
      operatorId: 'invalid-format',
      operatorKey:
        '0x89077693c9e3d91a6f5d29c2dfd2f59c30a816037edebaacf55cc6c0d5022db2',
    });
  } catch (error: any) {
    console.log('✅ Expected error:', error.message);
    console.log('Error code:', error.code);
    console.log('');
  }

  // Test Case 3: With invalid private key format
  console.log('═══════════════════════════════════════════════════════════');
  console.log('Test 3: Invalid private key format');
  console.log('═══════════════════════════════════════════════════════════\n');

  try {
    await createHederaToken({
      tokenName: 'Test Token',
      tokenSymbol: 'TEST',
      operatorId: '0.0.6855243',
      operatorKey: 'invalid-key-format',
    });
  } catch (error: any) {
    console.log('✅ Expected error:', error.message);
    console.log('Error code:', error.code);
    console.log('');
  }

  // Test Case 4: With valid credentials (should succeed)
  console.log('═══════════════════════════════════════════════════════════');
  console.log('Test 4: Valid credentials (should succeed)');
  console.log('═══════════════════════════════════════════════════════════\n');

  const validCredentials = {
    operatorId: '0.0.6855243',
    operatorKey:
      '0x89077693c9e3d91a6f5d29c2dfd2f59c30a816037edebaacf55cc6c0d5022db2',
  };

  try {
    const result = await createHederaToken({
      tokenName: 'Validation Test Token',
      tokenSymbol: 'VTT',
      decimals: 4,
      initialSupply: 10000,
      maxSupply: 100000,
      memo: 'Token created with validation test',
      ...validCredentials,
    });

    console.log('✅ Token created successfully!');
    console.log('Token ID:', result.tokenId);
    console.log('Token Name:', result.tokenName);
    console.log('Token Symbol:', result.tokenSymbol);
    console.log('Treasury Account:', result.treasuryAccountId);
    console.log('Initial Supply:', result.initialSupply);
    console.log('Max Supply:', result.maxSupply);
    console.log('\n🔗 View on HashScan:');
    console.log(`   https://hashscan.io/testnet/token/${result.tokenId}`);
  } catch (error: any) {
    console.error('❌ Unexpected error:', error.message);
    console.log('Error code:', error.code);
  }

  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('All tests completed!');
  console.log('═══════════════════════════════════════════════════════════');
}

// Run the test
testTokenWithValidation()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Test suite failed:', error);
    process.exit(1);
  });
