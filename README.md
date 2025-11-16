# HederaAI - AI-Powered DeFi Chatbot

<p align="center">
  <img alt="HederaAI - AI-Powered DeFi Chatbot" src="app/(chat)/opengraph-image.png">
  <h1 align="center">HederaAI</h1>
</p>

<p align="center">
  An AI-powered chatbot for decentralized finance operations on Hedera Network, featuring token creation, swapping, and liquidity management through natural language interactions.
</p>

<p align="center">
  <a href="#features"><strong>Features</strong></a> ·
  <a href="#prerequisites"><strong>Prerequisites</strong></a> ·
  <a href="#installation"><strong>Installation</strong></a> ·
  <a href="#configuration"><strong>Configuration</strong></a> ·
  <a href="#running-locally"><strong>Running Locally</strong></a> ·
  <a href="#uniswap-v2-liquidity"><strong>Uniswap V2 Liquidity</strong></a>
</p>
<br/>

## Features

### 🤖 AI-Powered Chat Interface

- **Natural Language Processing**: Interact with DeFi operations using plain English
- **Multi-Model Support**: Built with [AI SDK](https://sdk.vercel.ai/docs) supporting xAI (default), OpenAI, Anthropic, and more
- **Context-Aware**: Remembers your wallet address and deployed tokens across conversations

### 💰 Token Management

- **Create Tokens**: Deploy custom ERC-20 tokens on Hedera Testnet
- **Token Deployment**: Full token creation workflow with MetaMask integration
- **Token Tracking**: View all your deployed tokens with real-time balances
- **Multi-Token Support**: Manage multiple tokens simultaneously

### 🔄 Token Swapping

- **Uniswap V2 Integration**: Swap tokens through Uniswap V2 protocol
- **Auto-Fill Interface**: AI automatically fills token selection when you specify swap pairs
- **Real-Time Quotes**: Get live exchange rates with slippage protection
- **Transaction Tracking**: Monitor swap transactions with progress indicators

### 💧 Liquidity Management

- **Add Liquidity**: Provide liquidity to Uniswap V2 pools
- **Pool Creation**: Create new liquidity pools for token pairs
- **Ratio Validation**: Automatic validation of token ratios for existing pools
- **Liquidity Tracking**: Monitor your LP positions and returns

### 💼 Wallet Integration

- **Multi-Wallet Support**: Connect via MetaMask, WalletConnect, and more (via Reown AppKit)
- **Balance Checking**: View balances across multiple chains
  - **Hedera Testnet**: HBAR, USDC, USDT, WETH
  - **Ethereum Sepolia**: ETH, LINK, USDC, USDT
  - **Base Sepolia**: ETH, USDC, WETH
- **Portfolio Overview**: Comprehensive balance tracking across all networks
- **Transaction History**: View and track all your DeFi transactions

### 🛠️ Technical Stack

- **Next.js 15**: App Router with React Server Components
- **TypeScript**: Full type safety throughout the application
- **Wagmi & Viem**: Ethereum and Hedera network interactions
- **Drizzle ORM**: Type-safe database queries
- **PostgreSQL**: Persistent storage for chat history and token data
- **Redis**: Caching and session management
- **shadcn/ui**: Beautiful, accessible UI components
- **Tailwind CSS**: Modern styling with dark mode support

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** 18.x or higher
- **pnpm** 9.x or higher (package manager)
- **PostgreSQL** 14+ (for database)
- **Redis** 6+ (for caching)
- **MetaMask** or compatible Web3 wallet (for DeFi operations)

## Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd Hederaai
   ```

2. **Install dependencies**

   ```bash
   pnpm install
   ```

3. **Set up environment variables**

   ```bash
   cp env.example .env
   ```

4. **Configure your environment variables** (see Configuration section below)

5. **Set up the database**

   ```bash
   # Generate database migrations
   pnpm db:generate

   # Run migrations
   pnpm db:migrate
   ```

## Configuration

Edit the `.env` file with your configuration:

### Required Environment Variables

```env
# Database Configuration
POSTGRES_URL=postgresql://postgres:password@localhost:5432/ai_chatbot

# Redis Configuration
REDIS_URL=redis://localhost:6379

# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-here

# Reown AppKit (WalletConnect) Configuration
NEXT_PUBLIC_PROJECT_ID=your-reown-project-id-here

# AI Provider API Key (xAI, OpenAI, Anthropic, etc.)
AI_PROVIDER_API_KEY=your-api-key-here

# Vercel Blob Storage (optional, for file storage)
VERCEL_BLOB_READ_WRITE_TOKEN=your-blob-token-here
```

### Getting API Keys

- **Reown Project ID**: Sign up at [cloud.reown.com](https://cloud.reown.com) and create a project
- **AI Provider API Key**:
  - xAI: [x.ai](https://x.ai)
  - OpenAI: [platform.openai.com](https://platform.openai.com)
  - Anthropic: [console.anthropic.com](https://console.anthropic.com)

## Running Locally

1. **Start PostgreSQL and Redis**

   Using Docker Compose (recommended):

   ```bash
   docker-compose up -d
   ```

   Or start them manually if you have them installed locally.

2. **Run database migrations**

   ```bash
   pnpm db:migrate
   ```

3. **Start the development server**

```bash
pnpm dev
```

4. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

### Available Scripts

- `pnpm dev` - Start development server with Turbo
- `pnpm build` - Build for production
- `pnpm start` - Start production server
- `pnpm lint` - Run linter and format code
- `pnpm db:generate` - Generate database migrations
- `pnpm db:migrate` - Run database migrations
- `pnpm db:studio` - Open Drizzle Studio (database GUI)
- `pnpm test` - Run Playwright tests

## Uniswap V2 Liquidity

### Constant Product Formula

Uniswap V2 uses the constant product formula to maintain liquidity:

```
x * y = k
```

Where:

- `x` = Reserve of token A
- `y` = Reserve of token B
- `k` = Constant product (invariant)

### Adding Liquidity

When adding liquidity to a pool, you must maintain the existing ratio:

```
ratio = reserveB / reserveA
```

**For existing pools:**

- Your amounts must match the pool's ratio
- If pool ratio is 1:2, you must add tokens in 1:2 ratio
- Example: If adding 10 TokenA, you must add 20 TokenB

**For new pools:**

- You can set any initial ratio
- First liquidity provider sets the initial price

### Liquidity Token Calculation

When you add liquidity, you receive LP (Liquidity Provider) tokens proportional to your share:

```
LP_tokens = (amount_added / total_reserve) * total_LP_supply
```

Or for new pools:

```
LP_tokens = √(x * y)
```

Where:

- `x` = Amount of token A you're adding
- `y` = Amount of token B you're adding

### Minimum Amounts (Slippage Protection)

When adding liquidity, minimum amounts are calculated based on slippage tolerance:

```
amountAMin = amountADesired * (100 - slippage) / 100
amountBMin = amountBDesired * (100 - slippage) / 100
```

Example with 0.5% slippage:

- If adding 100 TokenA, minimum accepted = 99.5 TokenA
- If adding 200 TokenB, minimum accepted = 199 TokenB

### Removing Liquidity

When removing liquidity, you receive tokens proportional to your LP token share:

```
tokenA_received = (LP_tokens_burned / total_LP_supply) * reserveA
tokenB_received = (LP_tokens_burned / total_LP_supply) * reserveB
```

### Price Impact

The price impact when swapping is calculated as:

```
price_impact = (amount_in / reserve_in) * 100
```

Higher liquidity = Lower price impact = Better swap rates

## Usage Examples

### Creating a Token

```
User: "Create a token called MyCoin with symbol MC"
AI: [Sets up token creation and guides you through the form]
```

### Adding Liquidity

```
User: "Add liquidity to SOL/USDC pool"
AI: "How much SOL do you want to provide?"
User: "100 SOL"
AI: "How much USDC do you want to provide?"
User: "5000 USDC"
AI: [Prepares liquidity addition with validated ratio]
```

### Swapping Tokens

```
User: "Swap 10 ETH to USDC"
AI: [Auto-fills the swap form with ETH and USDC]
AI: "Enter the amount in the form, equivalent amount will be calculated automatically"
```

### Checking Balances

```
User: "Show my wallet balance"
AI: [Fetches and displays all token balances across networks]
```

## Network Support

- **Hedera Testnet** (Primary)
  - Chain ID: 296
  - Native Token: HBAR
  - Supported Tokens: USDC, USDT, WETH
- **Ethereum Sepolia** (Testnet)
  - Chain ID: 11155111
  - Native Token: ETH
  - Supported Tokens: LINK, USDC, USDT
- **Base Sepolia** (Testnet)
  - Chain ID: 84532
  - Native Token: ETH
  - Supported Tokens: USDC, WETH

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

See [LICENSE](LICENSE) file for details.
