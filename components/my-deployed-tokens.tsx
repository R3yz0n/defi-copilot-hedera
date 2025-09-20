'use client';

import { DeployedTokensList } from '@/components/deployed-tokens-list';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Coins } from 'lucide-react';

interface MyDeployedTokensProps {
  className?: string;
}

export function MyDeployedTokens({ className }: MyDeployedTokensProps) {
  return (
    <div className={className}>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Coins className="h-5 w-5" />
            <span>My Deployed Tokens</span>
          </CardTitle>
          <p className="text-sm text-gray-600">
            View all tokens you've deployed with their current balances in your
            wallet
          </p>
        </CardHeader>
        <CardContent>
          <DeployedTokensList limit={20} />
        </CardContent>
      </Card>
    </div>
  );
}
