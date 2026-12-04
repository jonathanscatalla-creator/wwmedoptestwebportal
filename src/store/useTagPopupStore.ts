'use client';

import { create } from 'zustand';
import type { CommunityEvent, LibraryDocument } from '@/types/communio';

export type TagVariant =
  | 'default'
  | 'red'
  | 'royal'
  | 'yellow'
  | 'gold'
  | 'teal'
  | 'orange'
  | 'emerald'
  | 'amber'
  | 'crimson'
  | 'slate'
  | 'purple';

export interface InfoPopupFact {
  label: string;
  value: string;
  target?: TagPopupTarget;
}

export interface InfoPopupTag {
  label: string;
  variant?: TagVariant;
  target: TagPopupTarget;
}

export type TagPopupTarget =
  | {
      kind: 'weekend';
      weekendId?: string;
      weekendDate?: string;
      batchNumber?: number;
      label?: string;
    }
  | {
      kind: 'profile';
      profileId?: string;
      displayName?: string;
      fallbackSubtitle?: string;
      fallbackParish?: string;
    }
  | {
      kind: 'dossier';
      profileId?: string;
      displayName?: string;
      mandateId?: string;
    }
  | {
      kind: 'love_circle';
      loveCircleId?: string;
      name?: string;
    }
  | {
      kind: 'deeper';
      deeperId?: string;
      batchLabel?: string;
      date?: string;
      venue?: string;
      presenterName?: string;
      participantName?: string;
    }
  | {
      kind: 'document';
      docId?: string;
      document?: LibraryDocument;
    }
  | {
      kind: 'event';
      eventId?: string;
      event?: CommunityEvent;
    }
  | {
      kind: 'info';
      title: string;
      category?: string;
      subtitle?: string;
      badgeLabel?: string;
      variant?: TagVariant;
      accentStrip?: 'red' | 'yellow' | 'teal' | 'orange';
      summary?: string;
      notes?: string;
      facts?: InfoPopupFact[];
      tags?: InfoPopupTag[];
    };

export type TagPopupEntry = TagPopupTarget & {
  key: string;
};

interface TagPopupState {
  popups: TagPopupEntry[];
  openTagPopup: (target: TagPopupTarget) => void;
  closePopupByKey: (key: string) => void;
  closeTopPopup: () => void;
  closeAllPopups: () => void;
}

let seq = 0;

export const useTagPopupStore = create<TagPopupState>((set) => ({
  popups: [],
  openTagPopup: (target) =>
    set((state) => {
      seq += 1;
      const entry: TagPopupEntry = {
        ...target,
        key: `tag-popup-${seq}`,
      };
      return {
        popups: [...state.popups, entry],
      };
    }),
  closePopupByKey: (key) =>
    set((state) => ({
      popups: state.popups.filter((p) => p.key !== key),
    })),
  closeTopPopup: () =>
    set((state) => ({
      popups: state.popups.slice(0, -1),
    })),
  closeAllPopups: () => set({ popups: [] }),
}));
