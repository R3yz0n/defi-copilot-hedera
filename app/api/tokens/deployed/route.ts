import { auth } from '@/app/(auth)/auth';
import { getDeployedTokensByUserId } from '@/lib/db/queries';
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
    const limit = Number.parseInt(searchParams.get('limit') || '50');
    const offset = Number.parseInt(searchParams.get('offset') || '0');

    const tokens = await getDeployedTokensByUserId({
      userId: session.user.id,
      limit,
      offset,
    });

    return NextResponse.json({
      success: true,
      data: tokens,
    });
  } catch (error) {
    console.error('Error fetching deployed tokens:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 },
    );
  }
}
