import { create } from 'zustand';

interface PrivacyModalStore {
  isOpen: boolean;
  openPrivacyModal: () => void;
  closePrivacyModal: () => void;
}

export const usePrivacyModal = create<PrivacyModalStore>((set) => ({
  isOpen: false,
  openPrivacyModal: () => set({ isOpen: true }),
  closePrivacyModal: () => set({ isOpen: false }),
}));
