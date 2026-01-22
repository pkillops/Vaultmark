import MiniSearch from "minisearch";
import type { Bookmark } from "@/lib/db/types";
import { extractDomain } from "@/lib/utils";

export interface SearchFilters {
  tags?: string[];
  site?: string;
  hasArchive?: boolean;
}

export interface ParsedSearch {
  query: string;
  filters: SearchFilters;
}

// Parse search query for filters like "tag:ai site:nytimes.com has:archive"
export function parseSearchQuery(searchString: string): ParsedSearch {
  const filters: SearchFilters = {
    tags: [],
  };
  let cleanQuery = searchString;

  // Extract tag: filters
  const tagMatches = searchString.matchAll(/tag:(\S+)/gi);
  for (const match of tagMatches) {
    filters.tags?.push(match[1].toLowerCase());
    cleanQuery = cleanQuery.replace(match[0], "");
  }

  // Extract site: filter
  const siteMatch = searchString.match(/site:(\S+)/i);
  if (siteMatch) {
    filters.site = siteMatch[1].toLowerCase();
    cleanQuery = cleanQuery.replace(siteMatch[0], "");
  }

  // Extract has:archive filter
  if (/has:archive/i.test(searchString)) {
    filters.hasArchive = true;
    cleanQuery = cleanQuery.replace(/has:archive/gi, "");
  }

  // Clean up the query
  cleanQuery = cleanQuery.trim().replace(/\s+/g, " ");

  return {
    query: cleanQuery,
    filters,
  };
}

export class BookmarkSearch {
  private miniSearch: MiniSearch<Bookmark>;

  constructor() {
    this.miniSearch = new MiniSearch<Bookmark>({
      fields: ["title", "description", "url", "tags", "notes", "siteName", "excerpt"],
      storeFields: ["id"],
      searchOptions: {
        boost: { title: 2, tags: 1.5 },
        fuzzy: 0.2,
        prefix: true,
      },
    });
  }

  indexBookmarks(bookmarks: Bookmark[]): void {
    this.miniSearch.removeAll();
    if (bookmarks.length > 0) {
      this.miniSearch.addAll(bookmarks);
    }
  }

  addBookmark(bookmark: Bookmark): void {
    this.miniSearch.add(bookmark);
  }

  updateBookmark(bookmark: Bookmark): void {
    this.miniSearch.discard(bookmark.id);
    this.miniSearch.add(bookmark);
  }

  removeBookmark(bookmarkId: string): void {
    this.miniSearch.discard(bookmarkId);
  }

  search(searchString: string, allBookmarks: Bookmark[]): Bookmark[] {
    const { query, filters } = parseSearchQuery(searchString);

    // Start with all bookmarks
    let results = allBookmarks;

    // Apply filters first
    if (filters.tags && filters.tags.length > 0) {
      results = results.filter((bookmark) =>
        filters.tags!.every((tag) =>
          bookmark.tags.some((t) => t.toLowerCase().includes(tag))
        )
      );
    }

    if (filters.site) {
      results = results.filter((bookmark) => {
        const domain = extractDomain(bookmark.url);
        return domain.toLowerCase().includes(filters.site!);
      });
    }

    if (filters.hasArchive !== undefined) {
      results = results.filter((bookmark) => {
        const hasArchive = !!bookmark.archived?.cid;
        return hasArchive === filters.hasArchive;
      });
    }

    // If there's a text query, use MiniSearch
    if (query) {
      const searchResults = this.miniSearch.search(query);
      const searchIds = new Set(searchResults.map((r) => r.id));

      // Keep only bookmarks that match both filters and search query
      results = results.filter((bookmark) => searchIds.has(bookmark.id));

      // Sort by MiniSearch relevance score
      const scoreMap = new Map(searchResults.map((r) => [r.id, r.score]));
      results.sort((a, b) => {
        const scoreA = scoreMap.get(a.id) || 0;
        const scoreB = scoreMap.get(b.id) || 0;
        return scoreB - scoreA;
      });
    } else {
      // No text query, sort by date
      results.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }

    return results;
  }

  getSuggestions(searchString: string): string[] {
    const { query } = parseSearchQuery(searchString);
    if (!query) return [];

    try {
      const results = this.miniSearch.autoSuggest(query, {
        boost: { title: 2 },
        fuzzy: 0.2,
      });

      return results.map((r) => r.suggestion).slice(0, 5);
    } catch {
      return [];
    }
  }
}
