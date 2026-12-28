'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'framer-motion';
import {
  XMarkIcon,
  ClockIcon,
  TrashIcon,
  ChatBubbleLeftRightIcon,
  ArrowLeftIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { API_BASE_URL as apiUrl } from '@/lib/config/api';

const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  const token = localStorage.getItem('agrisense_token');
  const expiry = localStorage.getItem('agrisense_token_expiry');
  if (!token || !expiry) return null;
  if (Date.now() > parseInt(expiry, 10)) return null;
  return token;
};

const authHeaders = (): HeadersInit => {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export function stripMachineLabels(text: string): string {
  return (text || '')
    .replace(
      /^\s*\*{0,2}\[(?:Direct Answer|How I Can Help You|Main Section[^\]]*|Secondary Section[^\]]*|Step-by-Step Guide|Recommended Action|Quick Summary)\]\*{0,2}:?\s*/gim,
      ''
    )
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function formatPreviewText(text: string): string {
  return stripMachineLabels(text)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_#`>~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface HistoryMessage {
  role: 'user' | 'assistant';
  message: string;
  timestamp: string;
}

interface ChatSession {
  sessionId: string;
  lastMessage: string;
  timestamp: string;
}

interface ChatHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSessionId?: string;
  onLoadSession?: (sessionId: string, messages: HistoryMessage[]) => void;
}

const ChatHistoryModal = React.memo(function ChatHistoryModal({
  isOpen,
  onClose,
  currentSessionId,
  onLoadSession,
}: ChatHistoryModalProps) {
  const [mounted, setMounted] = useState(false);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [view, setView] = useState<'sessions' | 'history'>('sessions');

  useEffect(() => {
    setMounted(true);
  }, []);

  const loadSessions = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`${apiUrl}/api/chatbot/sessions`, {
        credentials: 'include',
        headers: authHeaders(),
      });

      if (response.ok) {
        const data = await response.json();
        setSessions(data?.data?.sessions || []);
      } else {
        toast.error('Failed to load chat history');
      }
    } catch {
      toast.error('Failed to load chat history');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setView('sessions');
      setSelectedSession(null);
      loadSessions();
    }
  }, [isOpen, loadSessions]);

  const loadSessionHistory = useCallback(async (sessionId: string) => {
    try {
      setIsLoading(true);
      const response = await fetch(`${apiUrl}/api/chatbot/history/${encodeURIComponent(sessionId)}`, {
        credentials: 'include',
        headers: authHeaders(),
      });

      if (response.ok) {
        const data = await response.json();
        setHistory(data?.data?.history || []);
        setSelectedSession(sessionId);
        setView('history');
      } else {
        toast.error('Failed to load conversation');
      }
    } catch {
      toast.error('Failed to load conversation');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const deleteSession = useCallback(
    async (sessionId: string) => {
      if (!confirm('Are you sure you want to delete this conversation?')) return;

      try {
        const response = await fetch(`${apiUrl}/api/chatbot/history/${encodeURIComponent(sessionId)}`, {
          method: 'DELETE',
          credentials: 'include',
          headers: authHeaders(),
        });

        if (response.ok) {
          toast.success('Conversation deleted');
          loadSessions();
          if (selectedSession === sessionId) {
            setView('sessions');
            setSelectedSession(null);
          }
        } else {
          toast.error('Failed to delete conversation');
        }
      } catch {
        toast.error('Failed to delete conversation');
      }
    },
    [loadSessions, selectedSession]
  );

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Chat History"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />

          {/* Centered Modal Panel (no CSS translate colliding with Framer Motion transform) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 w-full max-w-2xl max-h-[85vh] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden"
          >
            {/* Sticky Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 shrink-0 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 bg-green-100 rounded-lg shrink-0">
                  <ClockIcon className="w-5 h-5 text-green-600" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-gray-900 truncate">
                    {view === 'sessions' ? 'Chat History' : 'Conversation Preview'}
                  </h2>
                  <p className="text-xs text-gray-500">
                    {view === 'sessions'
                      ? `${sessions.length} conversation${sessions.length !== 1 ? 's' : ''}`
                      : `${history.length} message${history.length !== 1 ? 's' : ''}`}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                aria-label="Close chat history"
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors shrink-0"
              >
                <XMarkIcon className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4">
              {isLoading ? (
                <div className="flex items-center justify-center py-14">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-green-600" />
                </div>
              ) : view === 'sessions' ? (
                <div className="space-y-3">
                  {sessions.length === 0 ? (
                    <div className="text-center py-12">
                      <ChatBubbleLeftRightIcon className="w-16 h-16 text-gray-300 mx-auto mb-3" />
                      <h3 className="text-base font-semibold text-gray-700 mb-1">
                        No chat history yet
                      </h3>
                      <p className="text-sm text-gray-500 max-w-xs mx-auto">
                        Your conversations will appear here once you start chatting with the AI assistant.
                      </p>
                      <button
                        onClick={onClose}
                        className="mt-5 px-5 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors"
                      >
                        Start Chatting
                      </button>
                    </div>
                  ) : (
                    sessions.map((session, index) => {
                      const isCurrent = session.sessionId === currentSessionId;
                      return (
                        <motion.div
                          key={session.sessionId}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: Math.min(index * 0.03, 0.2) }}
                          onClick={() => loadSessionHistory(session.sessionId)}
                          className={`group p-3.5 rounded-xl cursor-pointer transition-all border ${
                            isCurrent
                              ? 'bg-green-50/70 border-green-300'
                              : 'bg-gray-50/60 hover:bg-green-50/60 border-gray-200 hover:border-green-300'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="shrink-0 w-9 h-9 bg-green-100 rounded-lg flex items-center justify-center">
                              <ChatBubbleLeftRightIcon className="w-5 h-5 text-green-600" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900 truncate">
                                {formatPreviewText(session.lastMessage) || 'Saved conversation'}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <ClockIcon className="w-3 h-3 text-gray-400 shrink-0" />
                                <p className="text-xs text-gray-500">{session.timestamp}</p>
                                {isCurrent ? (
                                  <span className="text-[11px] font-medium text-green-700 bg-green-100 px-1.5 py-0.5 rounded">
                                    Active
                                  </span>
                                ) : null}
                              </div>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteSession(session.sessionId);
                              }}
                              className="opacity-70 group-hover:opacity-100 shrink-0 p-2 hover:bg-red-100 rounded-lg transition-all"
                              title="Delete conversation"
                              aria-label="Delete conversation"
                            >
                              <TrashIcon className="w-4 h-4 text-red-600" />
                            </button>
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <button
                    onClick={() => setView('sessions')}
                    className="inline-flex items-center gap-1.5 text-sm text-green-700 hover:text-green-800 font-medium"
                  >
                    <ArrowLeftIcon className="w-4 h-4" />
                    Back to all conversations
                  </button>

                  {history.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-8">
                      No messages found in this conversation.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {history.map((msg, index) => (
                        <div
                          key={index}
                          className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[85%] p-3.5 rounded-2xl text-sm ${
                              msg.role === 'user'
                                ? 'bg-green-600 text-white'
                                : 'bg-gray-100 text-gray-900 border border-gray-200'
                            }`}
                          >
                            {msg.role === 'user' ? (
                              <p className="whitespace-pre-wrap">{msg.message}</p>
                            ) : (
                              <div className="prose prose-sm max-w-none prose-p:my-1 prose-ul:my-1 prose-li:my-0.5 prose-strong:text-gray-900">
                                <ReactMarkdown>{stripMachineLabels(msg.message)}</ReactMarkdown>
                              </div>
                            )}
                            <p
                              className={`text-[11px] mt-1.5 ${
                                msg.role === 'user' ? 'text-green-100' : 'text-gray-500'
                              }`}
                            >
                              {msg.timestamp}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Sticky Footer */}
            {view === 'history' && selectedSession && (
              <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 shrink-0">
                <button
                  onClick={() => {
                    onLoadSession?.(selectedSession, history);
                    onClose();
                  }}
                  className="w-full px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm"
                >
                  Continue this conversation
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
});

export default ChatHistoryModal;
