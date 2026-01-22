"use client";

import { useState } from "react";
import { ExternalLink, Archive, Loader2, Trash2, Cloud } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { useAppStore } from "@/lib/store";
import { updateBookmark, deleteBookmark } from "@/lib/db";
import type { Bookmark } from "@/lib/db/types";
import { formatRelativeTime, extractDomain, truncate } from "@/lib/utils";

interface BookmarkCardProps {
  bookmark: Bookmark;
  onClick?: () => void;
}

export function BookmarkCard({ bookmark, onClick }: BookmarkCardProps) {
  const { toast } = useToast();
  const [isArchiving, setIsArchiving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const domain = extractDomain(bookmark.url);
  const hasArchive = !!bookmark.archived?.cid;

  const handleArchive = async (e: React.MouseEvent) => {
    e.stopPropagation();

    try {
      setIsArchiving(true);

      const response = await fetch("/api/archive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: bookmark.url }),
      });

      if (!response.ok) {
        throw new Error("Failed to archive");
      }

      const result = await response.json();

      await updateBookmark(bookmark.id, {
        archived: {
          cid: result.cid,
          archivedAt: new Date().toISOString(),
          provider: result.provider,
          status: "complete",
        },
      });

      toast({
        title: "Archived successfully",
        description: "Page content has been saved to IPFS.",
      });

      window.dispatchEvent(new CustomEvent("bookmarks-updated"));
    } catch (error) {
      console.error("Archive error:", error);
      toast({
        title: "Archive failed",
        description: "Failed to archive this bookmark. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsArchiving(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();

    if (!confirm("Are you sure you want to delete this bookmark?")) {
      return;
    }

    try {
      setIsDeleting(true);
      await deleteBookmark(bookmark.id);

      toast({
        title: "Bookmark deleted",
        description: "The bookmark has been removed.",
      });

      window.dispatchEvent(new CustomEvent("bookmarks-updated"));
    } catch (error) {
      console.error("Delete error:", error);
      toast({
        title: "Delete failed",
        description: "Failed to delete this bookmark. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleOpenArchive = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (bookmark.archived?.cid) {
      const gatewayUrl = process.env.NEXT_PUBLIC_IPFS_GATEWAY || "https://dweb.link/ipfs/";
      window.open(`${gatewayUrl}${bookmark.archived.cid}`, "_blank");
    }
  };

  return (
    <div
      className="group border rounded-lg p-4 hover:shadow-md transition-all cursor-pointer bg-card dyslexia-friendly"
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-foreground truncate">
              {bookmark.title}
            </h3>
            {hasArchive && (
              <Cloud className="h-4 w-4 text-primary flex-shrink-0" />
            )}
          </div>

          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
            <span className="truncate">{domain}</span>
            <span>•</span>
            <span>{formatRelativeTime(bookmark.createdAt)}</span>
          </div>

          {bookmark.description && (
            <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
              {truncate(bookmark.description, 150)}
            </p>
          )}

          {bookmark.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {bookmark.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 mt-3 pt-3 border-t opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            window.open(bookmark.url, "_blank");
          }}
        >
          <ExternalLink className="h-3 w-3 mr-1" />
          Open
        </Button>

        {hasArchive ? (
          <Button variant="outline" size="sm" onClick={handleOpenArchive}>
            <Cloud className="h-3 w-3 mr-1" />
            View Archive
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            onClick={handleArchive}
            disabled={isArchiving}
          >
            {isArchiving ? (
              <Loader2 className="h-3 w-3 mr-1 animate-spin" />
            ) : (
              <Archive className="h-3 w-3 mr-1" />
            )}
            Archive
          </Button>
        )}

        <Button
          variant="outline"
          size="sm"
          onClick={handleDelete}
          disabled={isDeleting}
          className="ml-auto text-destructive hover:text-destructive"
        >
          {isDeleting ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Trash2 className="h-3 w-3" />
          )}
        </Button>
      </div>
    </div>
  );
}
