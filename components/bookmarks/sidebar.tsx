"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { BookmarkIcon, Cloud, CloudOff, Upload, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAppStore } from "@/lib/store";
import { getTags } from "@/lib/db";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const {
    filters,
    setFilters,
    resetFilters,
    setAddBookmarkDialogOpen,
    setImportDialogOpen,
  } = useAppStore();

  const tags = useLiveQuery(() => getTags(), []);

  const handleFilterChange = (
    key: keyof typeof filters,
    value: string[] | string | undefined
  ) => {
    setFilters({ [key]: value });
  };

  return (
    <div className="w-64 border-r bg-card h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b">
        <h1 className="text-xl font-bold text-primary flex items-center gap-2">
          <BookmarkIcon className="h-5 w-5" />
          Vaultmark
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Decentralized bookmarks
        </p>
      </div>

      {/* Actions */}
      <div className="p-4 space-y-2 border-b">
        <Button
          onClick={() => setAddBookmarkDialogOpen(true)}
          className="w-full"
          size="sm"
        >
          Add Bookmark
        </Button>
        <div className="flex gap-2">
          <Button
            onClick={() => setImportDialogOpen(true)}
            variant="outline"
            size="sm"
            className="flex-1"
          >
            <Upload className="h-3 w-3 mr-1" />
            Import
          </Button>
          <Button
            onClick={() => {
              // Export functionality will be implemented
              window.dispatchEvent(new CustomEvent("export-bookmarks"));
            }}
            variant="outline"
            size="sm"
            className="flex-1"
          >
            <Download className="h-3 w-3 mr-1" />
            Export
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-4">
          {/* Archive status filter */}
          <div>
            <h3 className="text-sm font-semibold mb-2">Archive Status</h3>
            <div className="space-y-1">
              <button
                onClick={() => handleFilterChange("archiveStatus", "all")}
                className={cn(
                  "w-full text-left px-2 py-1.5 rounded text-sm hover:bg-accent transition-colors flex items-center justify-between",
                  filters.archiveStatus === "all" && "bg-accent font-medium"
                )}
              >
                <span>All Bookmarks</span>
              </button>
              <button
                onClick={() => handleFilterChange("archiveStatus", "archived")}
                className={cn(
                  "w-full text-left px-2 py-1.5 rounded text-sm hover:bg-accent transition-colors flex items-center gap-2",
                  filters.archiveStatus === "archived" && "bg-accent font-medium"
                )}
              >
                <Cloud className="h-3 w-3" />
                <span>Archived</span>
              </button>
              <button
                onClick={() => handleFilterChange("archiveStatus", "not-archived")}
                className={cn(
                  "w-full text-left px-2 py-1.5 rounded text-sm hover:bg-accent transition-colors flex items-center gap-2",
                  filters.archiveStatus === "not-archived" && "bg-accent font-medium"
                )}
              >
                <CloudOff className="h-3 w-3" />
                <span>Not Archived</span>
              </button>
            </div>
          </div>

          {/* Tags */}
          <div>
            <h3 className="text-sm font-semibold mb-2">Tags</h3>
            {tags && tags.length > 0 ? (
              <div className="space-y-1">
                {tags.map((tag) => {
                  const isSelected = filters.selectedTags?.includes(tag.name);
                  return (
                    <button
                      key={tag.id}
                      onClick={() => {
                        const newTags = isSelected
                          ? filters.selectedTags?.filter((t) => t !== tag.name) || []
                          : [...(filters.selectedTags || []), tag.name];
                        handleFilterChange("selectedTags", newTags);
                      }}
                      className={cn(
                        "w-full text-left px-2 py-1.5 rounded text-sm hover:bg-accent transition-colors flex items-center justify-between",
                        isSelected && "bg-accent font-medium"
                      )}
                    >
                      <span className="truncate">{tag.name}</span>
                      <Badge variant="secondary" className="ml-2 text-xs">
                        {tag.count}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No tags yet</p>
            )}
          </div>

          {/* Clear filters */}
          {(filters.selectedTags?.length || filters.archiveStatus !== "all") && (
            <Button
              onClick={resetFilters}
              variant="ghost"
              size="sm"
              className="w-full"
            >
              Clear Filters
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
