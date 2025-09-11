import { TokenSwap } from '@/components/token-swap';
import { TokenBalanceCard } from '@/components/token-balance';

export default function SwapPage() {
  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Token Swap</h1>
          <p className="text-muted-foreground">
            Swap between popular tokens on the Hedera network
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Token Balances */}
          <div>
            <TokenBalanceCard showAllTokens={true} />
          </div>

          {/* Swap Interface */}
          <div>
            <TokenSwap />
          </div>
        </div>

        {/* Features */}
        <div className="mt-12">
          <h2 className="text-2xl font-bold mb-6 text-center">Features</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-6 rounded-lg bg-muted/50">
              <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-purple-500/20 flex items-center justify-center">
                <span className="text-purple-500 font-bold text-xl">₪</span>
              </div>
              <h3 className="font-semibold mb-2">Popular Tokens</h3>
              <p className="text-sm text-muted-foreground">
                Support for HBAR, USDC, USDT, DAI, and WETH
              </p>
            </div>

            <div className="text-center p-6 rounded-lg bg-muted/50">
              <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-blue-500/20 flex items-center justify-center">
                <span className="text-blue-500 font-bold text-xl">⚡</span>
              </div>
              <h3 className="font-semibold mb-2">Fast Swaps</h3>
              <p className="text-sm text-muted-foreground">
                Quick and efficient token swaps on Hedera
              </p>
            </div>

            <div className="text-center p-6 rounded-lg bg-muted/50">
              <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-green-500/20 flex items-center justify-center">
                <span className="text-green-500 font-bold text-xl">💰</span>
              </div>
              <h3 className="font-semibold mb-2">Real-time Quotes</h3>
              <p className="text-sm text-muted-foreground">
                Live pricing and slippage protection
              </p>
            </div>
          </div>
        </div>

        {/* How to Use */}
        <div className="mt-12">
          <h2 className="text-2xl font-bold mb-6 text-center">How to Use</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="w-8 h-8 mx-auto mb-3 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                1
              </div>
              <h3 className="font-semibold mb-2">Connect Wallet</h3>
              <p className="text-sm text-muted-foreground">
                Connect your Hedera wallet to get started
              </p>
            </div>

            <div className="text-center">
              <div className="w-8 h-8 mx-auto mb-3 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                2
              </div>
              <h3 className="font-semibold mb-2">Select Tokens</h3>
              <p className="text-sm text-muted-foreground">
                Choose the tokens you want to swap
              </p>
            </div>

            <div className="text-center">
              <div className="w-8 h-8 mx-auto mb-3 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                3
              </div>
              <h3 className="font-semibold mb-2">Enter Amount</h3>
              <p className="text-sm text-muted-foreground">
                Specify how much you want to swap
              </p>
            </div>

            <div className="text-center">
              <div className="w-8 h-8 mx-auto mb-3 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                4
              </div>
              <h3 className="font-semibold mb-2">Confirm Swap</h3>
              <p className="text-sm text-muted-foreground">
                Review and confirm your transaction
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
