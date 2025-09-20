'use server';

import { addLiquidityToPool, type LiquidityParams } from '@/lib/uniswap-utils';

export interface AddLiquidityActionParams {
  tokenA: {
    address: string;
    symbol: string;
    decimals: number;
  };
  tokenB: {
    address: string;
    symbol: string;
    decimals: number;
  };
  amountA: string;
  amountB: string;
  slippage: number;
  deadline: number;
  userAddress: string;
  privateKey: string;
  network: 'hedera-testnet' | 'ethereum' | 'base';
}

export async function addLiquidityAction(params: AddLiquidityActionParams) {
  try {
    console.log('🚀 Starting liquidity addition process...');

    const liquidityParams: LiquidityParams = {
      tokenA: params.tokenA,
      tokenB: params.tokenB,
      amountA: params.amountA,
      amountB: params.amountB,
      slippage: params.slippage,
      deadline: params.deadline,
      routerAddress: '0x4160D2F9ee257Ca085026AdE3644b696A302958a', // Hedera Uniswap V2 Router
      userAddress: params.userAddress,
      privateKey: params.privateKey,
      network: params.network,
    };

    const result = await addLiquidityToPool(liquidityParams);

    if (result.success) {
      console.log('✅ Liquidity addition completed successfully');
      return {
        success: true,
        transactionHash: result.transactionHash,
        amountAUsed: result.amountAUsed,
        amountBUsed: result.amountBUsed,
        liquidityReceived: result.liquidityReceived,
        pairAddress: result.pairAddress,
        message: `Successfully added liquidity to ${params.tokenA.symbol}/${params.tokenB.symbol} pool!`,
      };
    } else {
      console.error('❌ Liquidity addition failed:', result.error);
      return {
        success: false,
        error: result.error,
        message: `Failed to add liquidity: ${result.error}`,
      };
    }
  } catch (error: any) {
    console.error('❌ Error in addLiquidityAction:', error);
    return {
      success: false,
      error: error.message || 'Unknown error occurred',
      message: `Failed to add liquidity: ${error.message || 'Unknown error occurred'}`,
    };
  }
}
