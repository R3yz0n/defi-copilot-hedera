'use client';

import cx from 'classnames';
import { format } from 'date-fns';

interface WalletBalanceData {
  address: string;
  balance: number;
  balanceWei: string;
  currency: string;
  network: string;
  timestamp: string;
  error?: string;
}

const SAMPLE: WalletBalanceData = {
  address: '0x1234567890123456789012345678901234567890',
  balance: 1.23456789,
  balanceWei: '1234567890000000000',
  currency: 'HBAR',
  network: 'Hedera Testnet',
  timestamp: new Date().toISOString(),
};

export function WalletBalance({
  walletBalance = SAMPLE,
}: {
  walletBalance?: WalletBalanceData;
}) {
  const formatBalance = (balance: number): string => {
    if (balance === 0) return '0';
    if (balance < 0.000001) return '< 0.000001';
    return balance.toFixed(6);
  };

  const formatAddress = (address: string): string => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatTimestamp = (timestamp: string): string => {
    return format(new Date(timestamp), 'MMM d, yyyy HH:mm');
  };

  return (
    <div
      className={cx(
        'flex flex-col gap-4 rounded-2xl p-6 skeleton-bg max-w-[400px]',
        'bg-gradient-to-br from-purple-500 to-indigo-600',
      )}
    >
      {/* Header */}
      <div className="flex flex-row justify-between items-center">
        <div className="flex flex-row gap-3 items-center">
          <div className="size-12 rounded-full bg-white/20 flex items-center justify-center">
            <div className="size-8 rounded-full bg-white/30 flex items-center justify-center">
              <span className="text-white font-bold text-lg">₪</span>
            </div>
          </div>
          <div className="text-white">
            <div className="text-sm font-medium opacity-90">Wallet Balance</div>
            <div className="text-xs opacity-75">{walletBalance.network}</div>
          </div>
        </div>

        {walletBalance.error ? (
          <div className="text-red-200 text-sm">⚠️ Error</div>
        ) : (
          <div className="text-green-200 text-sm">✓ Live</div>
        )}
      </div>

      {/* Balance Display */}
      <div className="flex flex-col gap-2">
        <div className="text-white">
          <div className="text-3xl font-bold">
            {walletBalance.error ? '--' : formatBalance(walletBalance.balance)}
          </div>
          <div className="text-lg opacity-90">{walletBalance.currency}</div>
        </div>

        {walletBalance.error && (
          <div className="text-red-200 text-sm bg-red-500/20 rounded-lg p-2">
            {walletBalance.error}
          </div>
        )}
      </div>

      {/* Address and Details */}
      <div className="flex flex-col gap-2 text-white/80 text-sm">
        <div className="flex justify-between">
          <span className="opacity-75">Address:</span>
          <span className="font-mono">
            {formatAddress(walletBalance.address)}
          </span>
        </div>

        <div className="flex justify-between">
          <span className="opacity-75">Raw Balance:</span>
          <span className="font-mono text-xs">
            {walletBalance.balanceWei} wei
          </span>
        </div>

        <div className="flex justify-between">
          <span className="opacity-75">Last Updated:</span>
          <span>{formatTimestamp(walletBalance.timestamp)}</span>
        </div>
      </div>

      {/* Network Badge */}
      <div className="flex justify-center">
        <div className="bg-white/20 rounded-full px-3 py-1 text-white text-xs font-medium">
          {walletBalance.network}
        </div>
      </div>
    </div>
  );
}
