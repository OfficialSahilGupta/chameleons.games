import React, { useState, useEffect } from 'react';
import { Socket } from 'socket.io-client';
import { motion, AnimatePresence } from 'framer-motion';
import ChatPanel from './ChatPanel';

interface FloatingChatProps {
  socket: Socket | null;
  code: string;
  disabled?: boolean;
  players?: string[];
  currentUsername?: string;
  currentUserId?: string;
}

export default function FloatingChat({ 
  socket, 
  code, 
  disabled, 
  players, 
  currentUsername, 
  currentUserId 
}: FloatingChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!socket) return;
    const handleNewMsg = (msg: any) => {
      // Only increment if we're not open, and it's for this room, and not from the system
      if (!isOpen && (!msg.roomCode || msg.roomCode === code) && msg.type !== 'system') {
        setUnreadCount(prev => prev + 1);
      }
    };
    socket.on('chat:message', handleNewMsg);
    return () => { socket.off('chat:message', handleNewMsg); };
  }, [socket, isOpen, code]);

  useEffect(() => {
    if (isOpen) setUnreadCount(0);
  }, [isOpen]);

  // Handle escape key to close and click outside
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) setIsOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (isOpen && !target.closest('#floating-chat-container')) {
        setIsOpen(false);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div id="floating-chat-container" className="fixed bottom-4 right-4 md:bottom-8 md:right-8 z-[200] flex flex-col items-end">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="mb-4 w-[90vw] md:w-[380px] h-[70vh] md:h-[600px] max-h-[800px] shadow-2xl rounded-2xl overflow-hidden origin-bottom-right"
          >
            {/* We reuse the ChatPanel component but let it take full height of this container */}
            <ChatPanel 
              socket={socket} 
              code={code} 
              disabled={disabled}
              players={players}
              currentUsername={currentUsername}
              currentUserId={currentUserId}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative flex items-center justify-center w-14 h-14 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full shadow-[0_0_20px_rgba(79,70,229,0.4)] transition-transform hover:scale-110 active:scale-95"
        aria-label="Toggle chat"
      >
        {!isOpen && unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-5 w-5 bg-red-500 border-2 border-white dark:border-slate-900 shadow-sm text-[10px] font-bold">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          </span>
        )}

        {isOpen ? (
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        )}
      </button>
    </div>
  );
}
