import { create } from 'zustand';

interface UIState {
  isMessagesOpen: boolean;
  toggleMessages: () => void;
  setMessagesOpen: (open: boolean) => void;
  unreadCount: number;
  incrementUnread: () => void;
  clearUnread: () => void;
  onlineCount: number | null;
  setOnlineCount: (count: number) => void;
}

export const useUIStore = create<UIState>((set) => ({
  isMessagesOpen: false,
  toggleMessages: () => set((state) => ({ isMessagesOpen: !state.isMessagesOpen })),
  setMessagesOpen: (open) => set({ isMessagesOpen: open }),
  unreadCount: 0,
  incrementUnread: () => set((state) => ({ unreadCount: state.unreadCount + 1 })),
  clearUnread: () => set({ unreadCount: 0 }),
  onlineCount: null,
  setOnlineCount: (count) => set({ onlineCount: count })
}));
