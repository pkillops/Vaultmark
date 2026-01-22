"use client";

import { useEffect, useState, useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { BookmarkCard } from "./bookmark-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppStore } from "@/lib/store";
import { getBookmarks } from "@/lib/db";
import { BookmarkSearch } from "@/lib/search";
import { extractDomain } from "@/lib/utils";
import type { Bookmark } from "@/lib/db/types";

const bookmarkSearch = new BookmarkSearch();

export function BookmarkList() {
  const { filters, setDetailDrawerOpen, setSelectedBookmark } = useAppStore();
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  const bookmarks = useLiveQuery(async () => {
    const result = await getBookmarks();
    setIsInitialLoading(false);
    return result;
  }, []);

  // Index bookmarks for search
  useEffect(() => {
    if (bookmarks) {
      bookmarkSearch.indexBookmarks(bookmarks);
    }
  }, [bookmarks]);

  // Filter and search bookmarks
  const filteredBookmarks = useMemo(() => {
    if (!bookmarks) return [];

    let results = [...bookmarks];

    // Apply archive status filter
    if (filters.archiveStatus === "archived") {
      results = results.filter((b) => !!b.archived?.cid);
    } else if (filters.archiveStatus === "not-archived") {
      results = results.filter((b) => !b.archived?.cid);
    }

    // Apply tag filter
    if (filters.selectedTags && filters.selectedTags.length > 0) {
      results = results.filter((b) =>
        filters.selectedTags!.some((tag) =>
          b.tags.some((t) => t.toLowerCase().includes(tag.toLowerCase()))
        )
      );
    }

    // Apply site filter
    if (filters.site) {
      results = results.filter((b) => {
        const domain = extractDomain(b.url);
        return domain.toLowerCase().includes(filters.site!.toLowerCase());
      });
    }

    // Apply search query
    if (filters.searchQuery && filters.searchQuery.trim()) {
      results = bookmarkSearch.search(filters.searchQuery, results);
    } else {
      // Sort by creation date if no search query
      results.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }

    return results;
  }, [bookmarks, filters]);

  const handleBookmarkClick = (bookmark: Bookmark) => {
    setSelectedBookmark(bookmark);
    setDetailDrawerOpen(true);
  };

  if (isInitialLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="border rounded-lg p-4 space-y-3">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-16 w-full" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-16" />
              <Skeleton className="h-6 w-16" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!bookmarks || bookmarks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="rounded-full bg-primary/10 p-6 mb-4">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-primary"
          >
            <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
          </svg>
        </div>
        <h3 className="text-xl font-semibold mb-2">No bookmarks yet</h3>
        <p className="text-muted-foreground mb-6 max-w-sm">
          Start building your collection by adding your first bookmark.
        </p>
      </div>
    );
  }

  if (filteredBookmarks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <h3 className="text-lg font-semibold mb-2">No results found</h3>
        <p className="text-muted-foreground">
          Try adjusting your search or filters.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-sm text-muted-foreground mb-4">
        {filteredBookmarks.length} bookmark{filteredBookmarks.length !== 1 ? "s" : ""}
      </div>
      {filteredBookmarks.map((bookmark) => (
        <BookmarkCard
          key={bookmark.id}
          bookmark={bookmark}
          onClick={() => handleBookmarkClick(bookmark)}
        />
      ))}
    </div>
  );
}
