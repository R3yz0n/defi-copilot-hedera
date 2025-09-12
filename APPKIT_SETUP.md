# Reown AppKit Integration Setup

This document explains how Reown AppKit has been integrated into your Next.js chatbot application.

## What's Been Implemented

### 1. Dependencies Installed
- `@reown/appkit` - Core AppKit library
- `@reown/appkit-adapter-wagmi` - Wagmi adapter for AppKit
- `wagmi` - React hooks for Ethereum
- `viem` - TypeScript interface for Ethereum
- `@tanstack/react-query` - Data fetching and caching

### 2. Configuration Files Created

#### `config/index.tsx`
- Wagmi adapter configuration
- Network setup (Mainnet, Arbitrum)
- Project ID validation

#### `context/index.tsx`
- AppKit context provider
- QueryClient setup
- WagmiProvider integration
- SSR support with cookie handling

### 3. Components Added

#### `components/connect-button.tsx`
- Wallet connection button using AppKit web components
- Displays connected wallet address
- Individual connector buttons for different wallets
- Disconnect functionality

### 4. Integration Points

#### `app/layout.tsx`
- ContextProvider wrapper for SSR support
- Cookie handling for wallet state persistence

#### `components/chat-header.tsx`
- Connect button integrated into chat header
- Responsive design with proper ordering

#### `next.config.ts`
- Webpack configuration for AppKit compatibility
- External dependencies configuration

## Setup Instructions

### 1. Get Project ID
1. Visit [Reown Dashboard](https://dashboard.reown.com)
2. Create a new project
3. Copy your project ID

### 2. Environment Configuration
Add to your `.env.local` file:
```bash
NEXT_PUBLIC_PROJECT_ID=your-reown-project-id-here
```

### 3. Supported Networks
Currently configured for:
- Ethereum Mainnet
- Arbitrum

To add more networks, update `config/index.tsx`:
```typescript
import { mainnet, arbitrum, polygon, base } from '@reown/appkit/networks'
export const networks = [mainnet, arbitrum, polygon, base]
```

## Usage

### Connect Wallet
The connect button is automatically available in the chat header. Users can:
1. Click the main AppKit button for wallet selection
2. Use individual connector buttons for specific wallets
3. View their connected wallet address
4. Disconnect when needed

### Smart Contract Interaction
Use Wagmi hooks for blockchain interactions:

```typescript
import { useReadContract, useWriteContract } from 'wagmi'

// Read from contract
const { data } = useReadContract({
  abi: contractAbi,
  address: contractAddress,
  functionName: 'totalSupply',
})

// Write to contract
const { writeContract } = useWriteContract()
```

## Features Included

- ✅ Wallet connection/disconnection
- ✅ Multiple wallet support (WalletConnect, Coinbase, Injected)
- ✅ SSR compatibility
- ✅ Responsive design
- ✅ TypeScript support
- ✅ Network switching
- ✅ Blockchain API integration

## Next Steps

1. **Get your Project ID** from Reown Dashboard
2. **Add it to environment variables**
3. **Test wallet connection** in development
4. **Customize networks** as needed
5. **Add smart contract interactions** using Wagmi hooks

## Troubleshooting

### Common Issues

1. **"Project ID is not defined" error**
   - Ensure `NEXT_PUBLIC_PROJECT_ID` is set in your environment variables

2. **Build errors**
   - Make sure all dependencies are installed: `pnpm install`

3. **Wallet not connecting**
   - Check browser console for errors
   - Ensure you're using HTTPS in production
   - Verify project ID is correct

### Support
- [Reown AppKit Documentation](https://docs.reown.com/appkit)
- [Wagmi Documentation](https://wagmi.sh)
- [Viem Documentation](https://viem.sh)
