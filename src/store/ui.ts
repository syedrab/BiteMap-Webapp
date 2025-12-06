import { create } from 'zustand';
import { VideoWithRelations } from '@/types/database';

interface UIState {
  // Video modal
  isVideoModalOpen: boolean;
  currentVideo: VideoWithRelations | null;
  videoQueue: VideoWithRelations[];
  currentVideoIndex: number;

  // Search
  isSearchOpen: boolean;
  searchQuery: string;

  // Mobile navigation
  isMobileNavOpen: boolean;

  // Location
  userLocation: { lat: number; lng: number } | null;
  selectedCity: string;

  // Actions
  openVideoModal: (video: VideoWithRelations, queue?: VideoWithRelations[], index?: number) => void;
  closeVideoModal: () => void;
  nextVideo: () => void;
  prevVideo: () => void;
  setSearchOpen: (open: boolean) => void;
  setSearchQuery: (query: string) => void;
  setMobileNavOpen: (open: boolean) => void;
  setUserLocation: (location: { lat: number; lng: number } | null) => void;
  setSelectedCity: (city: string) => void;
}

export const useUIStore = create<UIState>((set, get) => ({
  // Initial state
  isVideoModalOpen: false,
  currentVideo: null,
  videoQueue: [],
  currentVideoIndex: 0,
  isSearchOpen: false,
  searchQuery: '',
  isMobileNavOpen: false,
  userLocation: null,
  selectedCity: 'Dallas',

  // Actions
  openVideoModal: (video, queue = [], index = 0) => set({
    isVideoModalOpen: true,
    currentVideo: video,
    videoQueue: queue.length > 0 ? queue : [video],
    currentVideoIndex: index,
  }),

  closeVideoModal: () => set({
    isVideoModalOpen: false,
    currentVideo: null,
  }),

  nextVideo: () => {
    const { videoQueue, currentVideoIndex } = get();
    if (currentVideoIndex < videoQueue.length - 1) {
      const newIndex = currentVideoIndex + 1;
      set({
        currentVideoIndex: newIndex,
        currentVideo: videoQueue[newIndex],
      });
    }
  },

  prevVideo: () => {
    const { videoQueue, currentVideoIndex } = get();
    if (currentVideoIndex > 0) {
      const newIndex = currentVideoIndex - 1;
      set({
        currentVideoIndex: newIndex,
        currentVideo: videoQueue[newIndex],
      });
    }
  },

  setSearchOpen: (open) => set({ isSearchOpen: open }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setMobileNavOpen: (open) => set({ isMobileNavOpen: open }),
  setUserLocation: (location) => set({ userLocation: location }),
  setSelectedCity: (city) => set({ selectedCity: city }),
}));
