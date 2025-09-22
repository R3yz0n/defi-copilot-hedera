'use client';

import type { ChatMessage } from '@/lib/types';
import type { UseChatHelpers } from '@ai-sdk/react';
import { motion } from 'framer-motion';
import { memo } from 'react';
import { toast } from 'sonner';
import { Suggestion } from './elements/suggestion';
import type { VisibilityType } from './visibility-selector';

interface SuggestedActionsProps {
  chatId: string;
  sendMessage: UseChatHelpers<ChatMessage>['sendMessage'];
  selectedVisibilityType: VisibilityType;
  walletAddress?: string | null;
}

function PureSuggestedActions({
  chatId,
  sendMessage,
  selectedVisibilityType,
  walletAddress,
}: SuggestedActionsProps) {
  const suggestedActions = [
    'Show my wallet balance',
    'Create a new token called MyCoin',
    'Swap 1 HBAR for USDC',
    'Add liquidity to ETH/USDC pool',
    'Show my deployed tokens',
    'What can you help me with?',
  ];

  return (
    <div
      data-testid="suggested-actions"
      className="grid sm:grid-cols-2 gap-2 w-full"
    >
      {suggestedActions.map((suggestedAction, index) => (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ delay: 0.05 * index }}
          key={suggestedAction}
        >
          <Suggestion
            suggestion={suggestedAction}
            onClick={(suggestion) => {
              // Check if wallet is connected
              if (!walletAddress) {
                toast.error('Please connect your wallet to use the chat.');
                return;
              }

              window.history.replaceState({}, '', `/chat/${chatId}`);
              sendMessage({
                role: 'user',
                parts: [{ type: 'text', text: suggestion }],
              });
            }}
            className="text-left w-full h-auto whitespace-normal p-3"
          >
            {suggestedAction}
          </Suggestion>
        </motion.div>
      ))}
    </div>
  );
}

export const SuggestedActions = memo(
  PureSuggestedActions,
  (prevProps, nextProps) => {
    if (prevProps.chatId !== nextProps.chatId) return false;
    if (prevProps.selectedVisibilityType !== nextProps.selectedVisibilityType)
      return false;
    if (prevProps.walletAddress !== nextProps.walletAddress) return false;

    return true;
  },
);
