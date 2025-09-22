'use client';
import cx from 'classnames';
import { AnimatePresence, motion } from 'framer-motion';
import { memo, useState } from 'react';
import type { Vote } from '@/lib/db/schema';
import { DocumentToolResult } from './document';
import { PencilEditIcon, SparklesIcon } from './icons';
import { Response } from './elements/response';
import { MessageContent } from './elements/message';
import {
  Tool,
  ToolHeader,
  ToolContent,
  ToolInput,
  ToolOutput,
} from './elements/tool';
import { MessageActions } from './message-actions';
import { PreviewAttachment } from './preview-attachment';
import { Weather } from './weather';
import { WalletBalanceDisplay } from './wallet-balance-display';
import { SwapResult, TokenSwapResult } from './swap-result';
import Swap from './swap';
import { TokenCreationResult } from './token-creation-result';
import { LiquidityResult } from './liquidity-result';
import { MetaMaskLiquidity } from './metamask-liquidity';
import equal from 'fast-deep-equal';
import { cn, sanitizeText } from '@/lib/utils';
import { Button } from './ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';
import { MessageEditor } from './message-editor';
import { DocumentPreview } from './document-preview';
import { MessageReasoning } from './message-reasoning';
import type { UseChatHelpers } from '@ai-sdk/react';
import type { ChatMessage } from '@/lib/types';
import { useDataStream } from './data-stream-provider';

// Type narrowing is handled by TypeScript's control flow analysis
// The AI SDK provides proper discriminated unions for tool calls

const PurePreviewMessage = ({
  chatId,
  message,
  vote,
  isLoading,
  setMessages,
  regenerate,
  isReadonly,
  requiresScrollPadding,
}: {
  chatId: string;
  message: ChatMessage;
  vote: Vote | undefined;
  isLoading: boolean;
  setMessages: UseChatHelpers<ChatMessage>['setMessages'];
  regenerate: UseChatHelpers<ChatMessage>['regenerate'];
  isReadonly: boolean;
  requiresScrollPadding: boolean;
}) => {
  const [mode, setMode] = useState<'view' | 'edit'>('view');

  const attachmentsFromMessage = message.parts.filter(
    (part) => part.type === 'file',
  );

  useDataStream();

  return (
    <AnimatePresence>
      <motion.div
        data-testid={`message-${message.role}`}
        className="px-4 mx-auto w-full max-w-3xl group/message"
        initial={{ y: 5, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        data-role={message.role}
      >
        <div
          className={cn(
            'flex gap-4 w-full group-data-[role=user]/message:ml-auto group-data-[role=user]/message:max-w-2xl',
            {
              'w-full': mode === 'edit',
              'group-data-[role=user]/message:w-fit': mode !== 'edit',
            },
          )}
        >
          {message.role === 'assistant' && (
            <div className="flex justify-center items-center rounded-full ring-1 size-8 shrink-0 ring-border bg-background">
              <div className="translate-y-px">
                <SparklesIcon size={14} />
              </div>
            </div>
          )}

          <div
            className={cn('flex flex-col gap-4 w-full', {
              'min-h-96': message.role === 'assistant' && requiresScrollPadding,
            })}
          >
            {attachmentsFromMessage.length > 0 && (
              <div
                data-testid={`message-attachments`}
                className="flex flex-row gap-2 justify-end"
              >
                {attachmentsFromMessage.map((attachment) => (
                  <PreviewAttachment
                    key={attachment.url}
                    attachment={{
                      name: attachment.filename ?? 'file',
                      contentType: attachment.mediaType,
                      url: attachment.url,
                    }}
                  />
                ))}
              </div>
            )}

            {message.parts?.map((part, index) => {
              const { type } = part;
              const key = `message-${message.id}-part-${index}`;

              if (type === 'reasoning' && part.text?.trim().length > 0) {
                return (
                  <MessageReasoning
                    key={key}
                    isLoading={isLoading}
                    reasoning={part.text}
                  />
                );
              }

              if (type === 'text') {
                if (mode === 'view') {
                  return (
                    <div key={key} className="flex flex-row gap-2 items-start">
                      {message.role === 'user' && !isReadonly && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              data-testid="message-edit-button"
                              variant="ghost"
                              className="px-2 rounded-full opacity-0 h-fit text-muted-foreground group-hover/message:opacity-100"
                              onClick={() => {
                                setMode('edit');
                              }}
                            >
                              <PencilEditIcon />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Edit message</TooltipContent>
                        </Tooltip>
                      )}

                      <MessageContent
                        data-testid="message-content"
                        className={cn('justify-start items-start text-left', {
                          'bg-primary text-primary-foreground':
                            message.role === 'user',
                          'bg-transparent': message.role === 'assistant',
                        })}
                      >
                        <Response>{sanitizeText(part.text)}</Response>
                      </MessageContent>
                    </div>
                  );
                }

                if (mode === 'edit') {
                  return (
                    <div key={key} className="flex flex-row gap-2 items-start">
                      <div className="size-8" />

                      <MessageEditor
                        key={message.id}
                        message={message}
                        setMode={setMode}
                        setMessages={setMessages}
                        regenerate={regenerate}
                      />
                    </div>
                  );
                }
              }

              if (type === 'tool-getWeather') {
                const { toolCallId, state } = part;

                return (
                  <Tool key={toolCallId} defaultOpen={true}>
                    <ToolHeader type="tool-getWeather" state={state} />
                    <ToolContent>
                      {state === 'input-available' && (
                        <ToolInput input={part.input} />
                      )}
                      {state === 'output-available' && (
                        <ToolOutput
                          output={<Weather weatherAtLocation={part.output} />}
                          errorText={undefined}
                        />
                      )}
                    </ToolContent>
                  </Tool>
                );
              }

              if (type === 'tool-getWalletBalance') {
                const { toolCallId, state } = part;

                return (
                  <Tool key={toolCallId} defaultOpen={true}>
                    <ToolHeader type="tool-getWalletBalance" state={state} />
                    <ToolContent>
                      {state === 'input-available' && (
                        <ToolInput input={part.input} />
                      )}
                      {state === 'output-available' && (
                        <ToolOutput
                          output={
                            'error' in part.output ? (
                              <div className="p-2 text-red-500 rounded border">
                                Error: {String(part.output.error)}
                              </div>
                            ) : (
                              <WalletBalanceDisplay
                                walletAddress={part.output.walletAddress}
                                balances={part.output.balances}
                                portfolioSummary={part.output.portfolioSummary}
                                error={part.output.error}
                              />
                            )
                          }
                          errorText={undefined}
                        />
                      )}
                    </ToolContent>
                  </Tool>
                );
              }

              if (type === 'tool-getDeployedTokens') {
                const { toolCallId, state } = part as any;

                return (
                  <Tool key={toolCallId} defaultOpen={true}>
                    <ToolHeader type="tool-getDeployedTokens" state={state} />
                    <ToolContent>
                      {state === 'input-available' && (
                        <ToolInput input={(part as any).input} />
                      )}
                      {state === 'output-available' && (
                        <ToolOutput
                          output={
                            'error' in (part as any).output ? (
                              <div className="p-2 text-red-500 rounded border">
                                Error: {String((part as any).output.error)}
                              </div>
                            ) : (
                              <div className="space-y-4">
                                <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                                  <div className="flex items-center space-x-3 mb-3">
                                    <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg">
                                      <span className="text-white font-bold">
                                        🚀
                                      </span>
                                    </div>
                                    <div>
                                      <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                                        Deployed Tokens Dashboard
                                      </h3>
                                      <p className="text-sm text-gray-600 dark:text-gray-400">
                                        Professional Portfolio Overview
                                      </p>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border">
                                      <div className="text-sm text-gray-600 dark:text-gray-400">
                                        Total Tokens
                                      </div>
                                      <div className="text-2xl font-bold text-blue-600">
                                        {(part as any).output.totalTokens}
                                      </div>
                                    </div>
                                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border">
                                      <div className="text-sm text-gray-600 dark:text-gray-400">
                                        Active Tokens
                                      </div>
                                      <div className="text-2xl font-bold text-green-600">
                                        {(part as any).output.tokensWithBalance}
                                      </div>
                                    </div>
                                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border">
                                      <div className="text-sm text-gray-600 dark:text-gray-400">
                                        Success Rate
                                      </div>
                                      <div className="text-2xl font-bold text-purple-600">
                                        {(part as any).output.totalTokens > 0
                                          ? Math.round(
                                              ((part as any).output
                                                .tokensWithBalance /
                                                (part as any).output
                                                  .totalTokens) *
                                                100,
                                            )
                                          : 0}
                                        %
                                      </div>
                                    </div>
                                  </div>

                                  {(part as any).output.tokens &&
                                  (part as any).output.tokens.length > 0 ? (
                                    <div className="space-y-3">
                                      <h4 className="font-semibold text-gray-900 dark:text-white">
                                        Your Token Collection
                                      </h4>
                                      {(part as any).output.tokens
                                        .filter(
                                          (token: any) => token.hasBalance,
                                        )
                                        .map((token: any, index: number) => (
                                          <div
                                            key={`${token.contractAddress}-${index}`}
                                            className="bg-white dark:bg-gray-800 p-4 rounded-lg border hover:shadow-md transition-shadow"
                                          >
                                            <div className="flex items-center justify-between">
                                              <div className="flex items-center space-x-3">
                                                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                                                  <span className="text-white font-bold text-sm">
                                                    {token.symbol.charAt(0)}
                                                  </span>
                                                </div>
                                                <div>
                                                  <h5 className="font-semibold text-gray-900 dark:text-white">
                                                    {token.name}
                                                  </h5>
                                                  <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    {token.symbol}
                                                  </p>
                                                </div>
                                              </div>
                                              <div className="text-right">
                                                <div className="text-lg font-bold text-gray-900 dark:text-white">
                                                  {Number.parseFloat(
                                                    token.balance,
                                                  ).toLocaleString()}{' '}
                                                  {token.symbol}
                                                </div>
                                                <div className="text-sm text-green-600">
                                                  🟢 Active
                                                </div>
                                              </div>
                                            </div>
                                            <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                                              <div className="flex items-center justify-between text-sm">
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    navigator.clipboard.writeText(
                                                      token.contractAddress,
                                                    )
                                                  }
                                                  className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 cursor-pointer flex items-center space-x-1"
                                                  title="Copy contract address"
                                                >
                                                  <span>
                                                    Contract:{' '}
                                                    {token.contractAddress.slice(
                                                      0,
                                                      10,
                                                    )}
                                                    ...
                                                    {token.contractAddress.slice(
                                                      -8,
                                                    )}
                                                  </span>
                                                  <svg
                                                    className="w-3 h-3"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                  >
                                                    <path
                                                      strokeLinecap="round"
                                                      strokeLinejoin="round"
                                                      strokeWidth={2}
                                                      d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                                                    />
                                                  </svg>
                                                </button>
                                                <span className="text-gray-600 dark:text-gray-400">
                                                  {token.network}
                                                </span>
                                              </div>
                                            </div>
                                          </div>
                                        ))}
                                    </div>
                                  ) : (
                                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                                      <div className="text-4xl mb-2">🚀</div>
                                      <p>
                                        No active deployed tokens found. Create
                                        your first token or add balance to
                                        existing tokens!
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )
                          }
                          errorText={undefined}
                        />
                      )}
                    </ToolContent>
                  </Tool>
                );
              }

              if (type === 'tool-getComprehensiveBalances') {
                const { toolCallId, state } = part as any;

                return (
                  <Tool key={toolCallId} defaultOpen={true}>
                    <ToolHeader
                      type="tool-getComprehensiveBalances"
                      state={state}
                    />
                    <ToolContent>
                      {state === 'input-available' && (
                        <ToolInput input={(part as any).input} />
                      )}
                      {state === 'output-available' && (
                        <ToolOutput
                          output={
                            'error' in (part as any).output ? (
                              <div className="p-2 text-red-500 rounded border">
                                Error: {String((part as any).output.error)}
                              </div>
                            ) : (
                              <div className="space-y-4">
                                <div className="p-4 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-950/20 dark:to-blue-950/20 rounded-lg border border-green-200 dark:border-green-800">
                                  <div className="flex items-center space-x-3 mb-3">
                                    <div className="p-2 bg-gradient-to-r from-green-500 to-blue-600 rounded-lg">
                                      <span className="text-white font-bold">
                                        💰
                                      </span>
                                    </div>
                                    <div>
                                      <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                                        Comprehensive Portfolio Dashboard
                                      </h3>
                                      <p className="text-sm text-gray-600 dark:text-gray-400">
                                        Complete Wallet Analytics
                                      </p>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border">
                                      <div className="text-sm text-gray-600 dark:text-gray-400">
                                        Total Assets
                                      </div>
                                      <div className="text-2xl font-bold text-blue-600">
                                        {
                                          (part as any).output.summary
                                            .totalTokens
                                        }
                                      </div>
                                    </div>
                                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border">
                                      <div className="text-sm text-gray-600 dark:text-gray-400">
                                        Active Assets
                                      </div>
                                      <div className="text-2xl font-bold text-green-600">
                                        {
                                          (part as any).output.summary
                                            .tokensWithBalance
                                        }
                                      </div>
                                    </div>
                                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border">
                                      <div className="text-sm text-gray-600 dark:text-gray-400">
                                        Popular Tokens
                                      </div>
                                      <div className="text-2xl font-bold text-purple-600">
                                        {
                                          (part as any).output.summary
                                            .totalPopularTokens
                                        }
                                      </div>
                                    </div>
                                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border">
                                      <div className="text-sm text-gray-600 dark:text-gray-400">
                                        Deployed Tokens
                                      </div>
                                      <div className="text-2xl font-bold text-orange-600">
                                        {
                                          (part as any).output.summary
                                            .totalDeployedTokens
                                        }
                                      </div>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                    {(part as any).output.popularTokens &&
                                      (part as any).output.popularTokens
                                        .length > 0 && (
                                        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border">
                                          <h4 className="font-semibold text-gray-900 dark:text-white mb-3">
                                            🪙 Popular Tokens
                                          </h4>
                                          <div className="space-y-2">
                                            {(part as any).output.popularTokens
                                              .filter(
                                                (token: any) =>
                                                  token.hasBalance,
                                              )
                                              .slice(0, 5)
                                              .map(
                                                (token: any, index: number) => (
                                                  <div
                                                    key={`popular-${token.symbol}-${index}`}
                                                    className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-b-0"
                                                  >
                                                    <div className="flex items-center space-x-2">
                                                      <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                                                        <span className="text-white text-xs font-bold">
                                                          {token.symbol.charAt(
                                                            0,
                                                          )}
                                                        </span>
                                                      </div>
                                                      <span className="font-medium text-gray-900 dark:text-white">
                                                        {token.symbol}
                                                      </span>
                                                    </div>
                                                    <div className="text-right">
                                                      <div className="text-sm font-semibold text-gray-900 dark:text-white">
                                                        {Number.parseFloat(
                                                          token.balance,
                                                        ).toLocaleString()}
                                                      </div>
                                                      <div className="text-xs text-green-600">
                                                        Active
                                                      </div>
                                                    </div>
                                                  </div>
                                                ),
                                              )}
                                          </div>
                                        </div>
                                      )}

                                    {(part as any).output.deployedTokens &&
                                      (part as any).output.deployedTokens
                                        .length > 0 && (
                                        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border">
                                          <h4 className="font-semibold text-gray-900 dark:text-white mb-3">
                                            🚀 Your Deployed Tokens
                                          </h4>
                                          <div className="space-y-2">
                                            {(part as any).output.deployedTokens
                                              .filter(
                                                (token: any) =>
                                                  token.hasBalance,
                                              )
                                              .slice(0, 5)
                                              .map(
                                                (token: any, index: number) => (
                                                  <div
                                                    key={`deployed-${token.contractAddress}-${index}`}
                                                    className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-b-0"
                                                  >
                                                    <div className="flex items-center space-x-2">
                                                      <div className="w-6 h-6 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                                                        <span className="text-white text-xs font-bold">
                                                          {token.symbol.charAt(
                                                            0,
                                                          )}
                                                        </span>
                                                      </div>
                                                      <div>
                                                        <div className="font-medium text-gray-900 dark:text-white">
                                                          {token.name}
                                                        </div>
                                                        <button
                                                          type="button"
                                                          onClick={() =>
                                                            navigator.clipboard.writeText(
                                                              token.contractAddress,
                                                            )
                                                          }
                                                          className="text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 cursor-pointer flex items-center space-x-1"
                                                          title="Copy contract address"
                                                        >
                                                          <span>
                                                            {token.contractAddress.slice(
                                                              0,
                                                              6,
                                                            )}
                                                            ...
                                                            {token.contractAddress.slice(
                                                              -4,
                                                            )}
                                                          </span>
                                                          <svg
                                                            className="w-2 h-2"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            viewBox="0 0 24 24"
                                                          >
                                                            <path
                                                              strokeLinecap="round"
                                                              strokeLinejoin="round"
                                                              strokeWidth={2}
                                                              d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                                                            />
                                                          </svg>
                                                        </button>
                                                      </div>
                                                    </div>
                                                    <div className="text-right">
                                                      <div className="text-sm font-semibold text-gray-900 dark:text-white">
                                                        {Number.parseFloat(
                                                          token.balance,
                                                        ).toLocaleString()}
                                                      </div>
                                                      <div className="text-xs text-green-600">
                                                        Active
                                                      </div>
                                                    </div>
                                                  </div>
                                                ),
                                              )}
                                          </div>
                                        </div>
                                      )}
                                  </div>
                                </div>
                              </div>
                            )
                          }
                          errorText={undefined}
                        />
                      )}
                    </ToolContent>
                  </Tool>
                );
              }

              if (type === 'tool-createToken') {
                const { toolCallId, state } = part;

                return (
                  <Tool key={toolCallId} defaultOpen={true}>
                    <ToolHeader type="tool-createToken" state={state} />
                    <ToolContent>
                      {state === 'input-available' && (
                        <ToolInput input={part.input} />
                      )}
                      {state === 'output-available' && (
                        <ToolOutput
                          output={
                            'error' in part.output ? (
                              <div className="p-2 text-red-500 rounded border">
                                Error: {String(part.output.error)}
                              </div>
                            ) : (
                              <TokenCreationResult
                                success={part.output.success}
                                requiresFrontend={part.output.requiresFrontend}
                                tokenConfig={part.output.tokenConfig}
                                message={part.output.message}
                                error={part.output.error}
                              />
                            )
                          }
                          errorText={undefined}
                        />
                      )}
                    </ToolContent>
                  </Tool>
                );
              }

              if (type === 'tool-addLiquidity') {
                const { toolCallId, state } = part;

                return (
                  <Tool key={toolCallId} defaultOpen={true}>
                    <ToolHeader type="tool-addLiquidity" state={state} />
                    <ToolContent>
                      {state === 'input-available' && (
                        <ToolInput input={part.input} />
                      )}
                      {state === 'output-available' && (
                        <ToolOutput
                          output={
                            'error' in part.output ? (
                              <div className="p-2 text-red-500 rounded border">
                                Error: {String(part.output.error)}
                              </div>
                            ) : part.output.requiresMetaMask ? (
                              <div className="space-y-4">
                                <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                                  <div className="mb-4">
                                    <div className="prose dark:prose-invert max-w-none">
                                      <div
                                        dangerouslySetInnerHTML={{
                                          __html: sanitizeText(
                                            part.output.message,
                                          ),
                                        }}
                                      />
                                    </div>
                                  </div>
                                  <MetaMaskLiquidity
                                    instructions={part.output.instructions}
                                    liquidityData={part.output.liquidityData}
                                    canAddLiquidity={
                                      part.output.canAddLiquidity
                                    }
                                    approvalStatus={part.output.approvalStatus}
                                    onComplete={(result) => {
                                      console.log(
                                        'Liquidity addition completed:',
                                        result,
                                      );
                                    }}
                                  />
                                </div>
                              </div>
                            ) : (
                              <LiquidityResult
                                success={(part.output as any).success}
                                requiresFrontend={
                                  (part.output as any).requiresFrontend || false
                                }
                                liquidityConfig={
                                  (part.output as any).liquidityConfig ||
                                  undefined
                                }
                                message={(part.output as any).message}
                                error={(part.output as any).error}
                              />
                            )
                          }
                          errorText={undefined}
                        />
                      )}
                    </ToolContent>
                  </Tool>
                );
              }

              if (type === 'tool-swapTokens') {
                const { toolCallId, state } = part;

                return (
                  <Tool key={toolCallId} defaultOpen={true}>
                    <ToolHeader type="tool-swapTokens" state={state} />
                    <ToolContent>
                      {state === 'input-available' && (
                        <ToolInput input={part.input} />
                      )}
                      {state === 'output-available' && (
                        <ToolOutput
                          output={
                            'error' in part.output ? (
                              <div className="p-2 text-red-500 rounded border">
                                Error: {String(part.output.error)}
                              </div>
                            ) : part.output.component === 'Swap' ? (
                              <Swap />
                            ) : (
                              <TokenSwapResult
                                success={part.output.success}
                                requiresFrontend={part.output.requiresFrontend}
                                swapConfig={part.output.swapConfig}
                                message={part.output.message}
                                error={part.output.error}
                              />
                            )
                          }
                          errorText={undefined}
                        />
                      )}
                    </ToolContent>
                  </Tool>
                );
              }

              if (type === 'tool-getTokenBalances') {
                const { toolCallId, state } = part;

                return (
                  <Tool key={toolCallId} defaultOpen={true}>
                    <ToolHeader type="tool-getTokenBalances" state={state} />
                    <ToolContent>
                      {state === 'input-available' && (
                        <ToolInput input={part.input} />
                      )}
                      {state === 'output-available' && (
                        <ToolOutput
                          output={
                            <div className="space-y-4">
                              <div className="text-lg font-semibold">
                                Token Balances
                              </div>
                              <div className="grid grid-cols-1 gap-3">
                                {part.output.balances?.map((balance: any) => (
                                  <div
                                    key={balance.symbol}
                                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                                  >
                                    <div className="flex items-center gap-3">
                                      <div className="size-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold">
                                        {balance.symbol === 'HBAR'
                                          ? '₪'
                                          : balance.symbol === 'USDC'
                                            ? '$'
                                            : balance.symbol === 'USDT'
                                              ? '₮'
                                              : balance.symbol === 'DAI'
                                                ? '◈'
                                                : balance.symbol === 'WETH'
                                                  ? 'Ξ'
                                                  : '?'}
                                      </div>
                                      <div>
                                        <div className="font-medium">
                                          {balance.symbol}
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                          {balance.name}
                                        </div>
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <div className="font-medium">
                                        {balance.balanceFormatted}
                                      </div>
                                      <div className="text-sm text-muted-foreground">
                                        ${balance.usdValue?.toFixed(2)}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                              <div className="text-center p-3 bg-gradient-to-r from-purple-500/10 to-indigo-500/10 rounded-lg">
                                <div className="text-xl font-bold">
                                  ${part.output.totalValue?.toFixed(2)}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                  Total Portfolio Value
                                </div>
                              </div>
                            </div>
                          }
                          errorText={undefined}
                        />
                      )}
                    </ToolContent>
                  </Tool>
                );
              }

              if (type === 'tool-tokenSwap') {
                const { toolCallId, state } = part;

                return (
                  <Tool key={toolCallId} defaultOpen={true}>
                    <ToolHeader type="tool-tokenSwap" state={state} />
                    <ToolContent>
                      {state === 'input-available' && (
                        <ToolInput input={part.input} />
                      )}
                      {state === 'output-available' && (
                        <ToolOutput
                          output={
                            'error' in part.output ? (
                              <div className="p-2 text-red-500 rounded border">
                                Error: {String(part.output.error)}
                              </div>
                            ) : part.output.component === 'Swap' ? (
                              <Swap />
                            ) : (
                              <SwapResult result={part.output} />
                            )
                          }
                          errorText={undefined}
                        />
                      )}
                    </ToolContent>
                  </Tool>
                );
              }

              if (type === 'tool-createDocument') {
                const { toolCallId, state } = part;

                return (
                  <Tool key={toolCallId} defaultOpen={true}>
                    <ToolHeader type="tool-createDocument" state={state} />
                    <ToolContent>
                      {state === 'input-available' && (
                        <ToolInput input={part.input} />
                      )}
                      {state === 'output-available' && (
                        <ToolOutput
                          output={
                            'error' in part.output ? (
                              <div className="p-2 text-red-500 rounded border">
                                Error: {String(part.output.error)}
                              </div>
                            ) : (
                              <DocumentPreview
                                isReadonly={isReadonly}
                                result={part.output}
                              />
                            )
                          }
                          errorText={undefined}
                        />
                      )}
                    </ToolContent>
                  </Tool>
                );
              }

              if (type === 'tool-updateDocument') {
                const { toolCallId, state } = part;

                return (
                  <Tool key={toolCallId} defaultOpen={true}>
                    <ToolHeader type="tool-updateDocument" state={state} />
                    <ToolContent>
                      {state === 'input-available' && (
                        <ToolInput input={part.input} />
                      )}
                      {state === 'output-available' && (
                        <ToolOutput
                          output={
                            'error' in part.output ? (
                              <div className="p-2 text-red-500 rounded border">
                                Error: {String(part.output.error)}
                              </div>
                            ) : (
                              <DocumentToolResult
                                type="update"
                                result={part.output}
                                isReadonly={isReadonly}
                              />
                            )
                          }
                          errorText={undefined}
                        />
                      )}
                    </ToolContent>
                  </Tool>
                );
              }

              if (type === 'tool-requestSuggestions') {
                const { toolCallId, state } = part;

                return (
                  <Tool key={toolCallId} defaultOpen={true}>
                    <ToolHeader type="tool-requestSuggestions" state={state} />
                    <ToolContent>
                      {state === 'input-available' && (
                        <ToolInput input={part.input} />
                      )}
                      {state === 'output-available' && (
                        <ToolOutput
                          output={
                            'error' in part.output ? (
                              <div className="p-2 text-red-500 rounded border">
                                Error: {String(part.output.error)}
                              </div>
                            ) : (
                              <DocumentToolResult
                                type="request-suggestions"
                                result={part.output}
                                isReadonly={isReadonly}
                              />
                            )
                          }
                          errorText={undefined}
                        />
                      )}
                    </ToolContent>
                  </Tool>
                );
              }
            })}

            {!isReadonly && (
              <MessageActions
                key={`action-${message.id}`}
                chatId={chatId}
                message={message}
                vote={vote}
                isLoading={isLoading}
              />
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export const PreviewMessage = memo(
  PurePreviewMessage,
  (prevProps, nextProps) => {
    if (prevProps.isLoading !== nextProps.isLoading) return false;
    if (prevProps.message.id !== nextProps.message.id) return false;
    if (prevProps.requiresScrollPadding !== nextProps.requiresScrollPadding)
      return false;
    if (!equal(prevProps.message.parts, nextProps.message.parts)) return false;
    if (!equal(prevProps.vote, nextProps.vote)) return false;

    return false;
  },
);

export const ThinkingMessage = () => {
  const role = 'assistant';

  return (
    <motion.div
      data-testid="message-assistant-loading"
      className="px-4 mx-auto w-full max-w-3xl group/message min-h-96"
      initial={{ y: 5, opacity: 0 }}
      animate={{ y: 0, opacity: 1, transition: { delay: 1 } }}
      data-role={role}
    >
      <div
        className={cx(
          'flex gap-4 group-data-[role=user]/message:px-3 w-full group-data-[role=user]/message:w-fit group-data-[role=user]/message:ml-auto group-data-[role=user]/message:max-w-2xl group-data-[role=user]/message:py-2 rounded-xl',
          {
            'group-data-[role=user]/message:bg-muted': true,
          },
        )}
      >
        <div className="flex justify-center items-center rounded-full ring-1 size-8 shrink-0 ring-border">
          <SparklesIcon size={14} />
        </div>

        <div className="flex flex-col gap-2 w-full">
          <div className="flex flex-col gap-4 text-muted-foreground">
            Hmm...
          </div>
        </div>
      </div>
    </motion.div>
  );
};
