"use client";

import { useEffect } from "react";
import { Sidebar } from "@/components/bookmarks/sidebar";
import { SearchBar } from "@/components/search/search-bar";
import { BookmarkList } from "@/components/bookmarks/bookmark-list";
import { AddBookmarkDialog } from "@/components/bookmarks/add-bookmark-dialog";
import { ImportDialog } from "@/components/import-export/import-dialog";
import { useToast } from "@/components/ui/use-toast";
import { exportBookmarksAsJSON } from "@/lib/export";

export default function Home() {
  const { toast } = useToast();

  useEffect(() => {
    // Handle export event
    const handleExport = async () => {
      try {
        await exportBookmarksAsJSON();
        toast({
          title: "Export successful",
          description: "Your bookmarks have been exported as JSON.",
        });
      } catch (error) {
        toast({
          title: "Export failed",
          description: "Failed to export bookmarks. Please try again.",
          variant: "destructive",
        });
      }
    };

    window.addEventListener("export-bookmarks", handleExport);

    return () => {
      window.removeEventListener("export-bookmarks", handleExport);
    };
  }, [toast]);

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <Sidebar />

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="border-b bg-card p-4">
          <div className="max-w-4xl mx-auto">
            <SearchBar />
          </div>
        </header>

        {/* Bookmark list */}
        <main className="flex-1 overflow-y-auto p-4">
          <div className="max-w-4xl mx-auto">
            <BookmarkList />
          </div>
        </main>
      </div>

      {/* Dialogs */}
      <AddBookmarkDialog />
      <ImportDialog />
    </div>
  );
}
