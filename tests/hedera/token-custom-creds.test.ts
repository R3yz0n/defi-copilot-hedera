import {
  Client,
  PrivateKey,
  TokenCreateTransaction,
  TokenSupplyType,
} from '@hashgraph/sdk';

async function testTokenWithCustomCredentials() {
  // Using the provided credentials
  const customOperatorId = '0.0.6855243';
  const customOperatorKey =
    '0x89077693c9e3d91a6f5d29c2dfd2f59c30a816037edebaacf55cc6c0d5022db2';

  let client: Client | null = null;

  try {
    console.log('🚀 Starting token creation test with custom credentials...\n');
    console.log('Using provided credentials:');
    console.log('Account ID:', customOperatorId);
    console.log('Private Key:', `${customOperatorKey.substring(0, 20)}...`);
    console.log('\n-----------------------------------\n');

    // Parse the private key
    const operatorKey = PrivateKey.fromStringECDSA(customOperatorKey);

    // Initialize client for testnet
    client = Client.forTestnet();
    client.setOperator(customOperatorId, operatorKey);

    // Generate token keys
    const supplyKey = PrivateKey.generateECDSA();
    const adminKey = supplyKey; // Using same key for simplicity

    // Token configuration
    const tokenConfig = {
      name: 'Custom Test Token',
      symbol: 'CTT',
      decimals: 6,
      initialSupply: 500_000,
      maxSupply: 5_000_000,
      memo: 'Token created with custom credentials',
    };

    console.log('📝 Token Configuration:');
    console.log('  Name:', tokenConfig.name);
    console.log('  Symbol:', tokenConfig.symbol);
    console.log('  Decimals:', tokenConfig.decimals);
    console.log(
      '  Initial Supply:',
      tokenConfig.initialSupply.toLocaleString(),
    );
    console.log('  Max Supply:', tokenConfig.maxSupply.toLocaleString());
    console.log('  Memo:', tokenConfig.memo);
    console.log('\n-----------------------------------\n');

    console.log('⏳ Creating token on Hedera testnet...\n');

    // Build & execute the token creation transaction
    const transaction = new TokenCreateTransaction()
      .setTokenName(tokenConfig.name)
      .setTokenSymbol(tokenConfig.symbol)
      .setDecimals(tokenConfig.decimals)
      .setInitialSupply(tokenConfig.initialSupply)
      .setSupplyType(TokenSupplyType.Finite)
      .setMaxSupply(tokenConfig.maxSupply)
      .setTreasuryAccountId(customOperatorId)
      .setAdminKey(adminKey.publicKey)
      .setSupplyKey(supplyKey.publicKey)
      .setTokenMemo(tokenConfig.memo)
      .freezeWith(client);

    const signedTx = await transaction.sign(adminKey);
    const txResponse = await signedTx.execute(client);
    const receipt = await txResponse.getReceipt(client);
    const tokenId = receipt.tokenId;

    if (!tokenId) {
      throw new Error('Failed to get token ID from receipt.');
    }

    console.log('✅ Token created successfully!\n');
    console.log('📊 Token Details:');
    console.log('  Token ID:', tokenId.toString());
    console.log('  Token Name:', tokenConfig.name);
    console.log('  Token Symbol:', tokenConfig.symbol);
    console.log('  Decimals:', tokenConfig.decimals);
    console.log(
      '  Initial Supply:',
      tokenConfig.initialSupply.toLocaleString(),
    );
    console.log('  Max Supply:', tokenConfig.maxSupply.toLocaleString());
    console.log('  Treasury Account:', customOperatorId);
    console.log(
      '  Admin Key:',
      `${adminKey.publicKey.toString().substring(0, 30)}...`,
    );
    console.log(
      '  Supply Key:',
      `${supplyKey.publicKey.toString().substring(0, 30)}...`,
    );

    console.log('\n-----------------------------------\n');
    console.log('⏳ Waiting 5 seconds for Mirror Node to update...\n');
    await new Promise((resolve) => setTimeout(resolve, 5000));

    // Query the balance from Mirror Node
    console.log('🔍 Querying token balance from Mirror Node...\n');
    const mirrorNodeUrl = `https://testnet.mirrornode.hedera.com/api/v1/accounts/${customOperatorId}/tokens?token.id=${tokenId}`;

    const response = await fetch(mirrorNodeUrl);
    const data = await response.json();

    if (data.tokens && data.tokens.length > 0) {
      const balance = data.tokens[0].balance;
      console.log('💰 Treasury Balance:');
      console.log(`  ${balance.toLocaleString()} ${tokenConfig.symbol}`);

      // Calculate the actual token amount considering decimals
      const actualAmount = balance / Math.pow(10, tokenConfig.decimals);
      console.log(
        `  (${actualAmount.toLocaleString()} actual ${tokenConfig.symbol} with ${tokenConfig.decimals} decimals)`,
      );
    } else {
      console.log(
        '⚠️ Balance not yet available in Mirror Node. Try again in a few seconds.',
      );
    }

    console.log('\n-----------------------------------\n');
    console.log('🎉 Token creation test completed successfully!');
    console.log('\n📌 You can view your token on HashScan:');
    console.log(`   https://hashscan.io/testnet/token/${tokenId}`);
    console.log('\n📊 View your account on HashScan:');
    console.log(`   https://hashscan.io/testnet/account/${customOperatorId}`);

    client.close();
    return tokenId.toString();
  } catch (error) {
    if (client) {
      client.close();
    }

    console.error('\n❌ Token creation failed:');
    console.error('Error:', error);

    if (error instanceof Error) {
      if (error.message.includes('INVALID_SIGNATURE')) {
        console.error(
          '\n💡 Tip: The private key might not match the account ID.',
        );
        console.error('   Please verify that the credentials are correct.');
      } else if (error.message.includes('INSUFFICIENT_PAYER_BALANCE')) {
        console.error(
          '\n💡 Tip: The account may not have enough HBAR to create a token.',
        );
        console.error(
          '   You need at least 1 HBAR for token creation on testnet.',
        );
      } else if (error.message.includes('INSUFFICIENT_TX_FEE')) {
        console.error('\n💡 Tip: Transaction fee might be insufficient.');
      }
    }

    throw error;
  }
}

// Run the test
testTokenWithCustomCredentials()
  .then((tokenId) => {
    console.log('\n✅ Test completed successfully!');
    console.log('Created Token ID:', tokenId);
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Test failed!');
    process.exit(1);
  });
