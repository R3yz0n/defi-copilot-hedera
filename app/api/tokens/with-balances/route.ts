import { auth } from '@/app/(auth)/auth';
import { getDeployedTokensByUserId } from '@/lib/db/queries';
import { getDeployedTokensBalances } from '@/lib/token-balance-utils';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'User not authenticated' },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(request.url);
    const walletAddress = searchParams.get('walletAddress');
    const limit = Number.parseInt(searchParams.get('limit') || '50');
    const offset = Number.parseInt(searchParams.get('offset') || '0');

    if (!walletAddress) {
      return NextResponse.json(
        { error: 'walletAddress parameter is required' },
        { status: 400 },
      );
    }

    // Get deployed tokens from database
    const deployedTokens = await getDeployedTokensByUserId({
      userId: session.user.id,
      limit,
      offset,
    });

    // Get balances for each token
    const tokensWithBalances = await getDeployedTokensBalances(
      deployedTokens,
      walletAddress,
    );

    return NextResponse.json({
      success: true,
      data: tokensWithBalances,
      walletAddress,
    });
  } catch (error) {
    console.error('Error fetching deployed tokens with balances:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 },
    );
  }
}
