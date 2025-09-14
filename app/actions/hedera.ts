'use server';

import { createHederaAccount } from '@/lib/hedera/create-account';

export async function createHederaAccountAction() {
  try {
    const result = await createHederaAccount();
    console.log('✅ Account created successfully!');
    console.log('Account ID:', result.accountId);
    console.log('Public Key:', result.publicKey);
    console.log('Private Key:', result.privateKey);
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('❌ Error creating Hedera account:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
