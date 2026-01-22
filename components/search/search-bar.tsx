"use client";

import { useState, useEffect } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/lib/store";

export function SearchBar() {
  const { filters, setFilters } = useAppStore();
  const [searchValue, setSearchValue] = useState(filters.searchQuery || "");

  useEffect(() => {
    const handler = setTimeout(() => {
      setFilters({ searchQuery: searchValue });
    }, 300);

    return () => clearTimeout(handler);
  }, [searchValue, setFilters]);

  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      <Input
        type="text"
        placeholder="Search bookmarks... (try: tag:ai, site:github.com, has:archive)"
        value={searchValue}
        onChange={(e) => setSearchValue(e.target.value)}
        className="pl-9 pr-9"
      />
      {searchValue && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSearchValue("")}
          className="absolute right-1 top-1/2 transform -translate-y-1/2 h-7 w-7 p-0"
        >
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
