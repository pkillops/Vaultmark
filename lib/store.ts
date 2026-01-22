import { create } from "zustand";
import type { Bookmark, Tag } from "./db/types";

interface BookmarkFilters {
  searchQuery: string;
  selectedTags: string[];
  archiveStatus?: "all" | "archived" | "not-archived";
  site?: string;
}

interface AppState {
  // UI state
  sidebarOpen: boolean;
  selectedBookmark: Bookmark | null;
  detailDrawerOpen: boolean;
  addBookmarkDialogOpen: boolean;
  importDialogOpen: boolean;

  // Data state
  bookmarks: Bookmark[];
  tags: Tag[];
  filters: BookmarkFilters;
  isLoading: boolean;

  // Actions
  setSidebarOpen: (open: boolean) => void;
  setSelectedBookmark: (bookmark: Bookmark | null) => void;
  setDetailDrawerOpen: (open: boolean) => void;
  setAddBookmarkDialogOpen: (open: boolean) => void;
  setImportDialogOpen: (open: boolean) => void;
  setBookmarks: (bookmarks: Bookmark[]) => void;
  setTags: (tags: Tag[]) => void;
  setFilters: (filters: Partial<BookmarkFilters>) => void;
  resetFilters: () => void;
  setIsLoading: (loading: boolean) => void;
}

const defaultFilters: BookmarkFilters = {
  searchQuery: "",
  selectedTags: [],
  archiveStatus: "all",
};

export const useAppStore = create<AppState>((set) => ({
  // Initial state
  sidebarOpen: true,
  selectedBookmark: null,
  detailDrawerOpen: false,
  addBookmarkDialogOpen: false,
  importDialogOpen: false,
  bookmarks: [],
  tags: [],
  filters: defaultFilters,
  isLoading: false,

  // Actions
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setSelectedBookmark: (bookmark) => set({ selectedBookmark: bookmark }),
  setDetailDrawerOpen: (open) =>
    set((state) => ({
      detailDrawerOpen: open,
      selectedBookmark: open ? state.selectedBookmark : null,
    })),
  setAddBookmarkDialogOpen: (open) => set({ addBookmarkDialogOpen: open }),
  setImportDialogOpen: (open) => set({ importDialogOpen: open }),
  setBookmarks: (bookmarks) => set({ bookmarks }),
  setTags: (tags) => set({ tags }),
  setFilters: (newFilters) =>
    set((state) => ({
      filters: { ...state.filters, ...newFilters },
    })),
  resetFilters: () => set({ filters: defaultFilters }),
  setIsLoading: (loading) => set({ isLoading: loading }),
}));
