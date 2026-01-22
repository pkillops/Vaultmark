"use client";

import { useState, useRef } from "react";
import { nanoid } from "nanoid";
import Papa from "papaparse";
import { Upload, FileJson, FileText, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { useAppStore } from "@/lib/store";
import { createBookmark, getBookmarkByUrl } from "@/lib/db";
import type { Bookmark } from "@/lib/db/types";

interface PocketCSVRow {
  url: string;
  title: string;
  tags?: string;
  time_added?: string;
  excerpt?: string;
}

export function ImportDialog() {
  const { importDialogOpen, setImportDialogOpen } = useAppStore();
  const { toast } = useToast();
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleJSONImport = async (file: File) => {
    try {
      setIsImporting(true);
      const text = await file.text();
      const data = JSON.parse(text);

      if (!Array.isArray(data)) {
        throw new Error("JSON file must contain an array of bookmarks");
      }

      let imported = 0;
      let skipped = 0;

      for (const item of data) {
        // Check if bookmark already exists
        const existing = await getBookmarkByUrl(item.url);
        if (existing) {
          skipped++;
          continue;
        }

        const bookmark: Bookmark = {
          id: item.id || nanoid(),
          url: item.url,
          title: item.title || item.url,
          description: item.description,
          tags: item.tags || [],
          notes: item.notes,
          createdAt: item.createdAt || new Date().toISOString(),
          updatedAt: item.updatedAt || new Date().toISOString(),
          archived: item.archived,
          faviconUrl: item.faviconUrl,
          siteName: item.siteName,
          excerpt: item.excerpt,
          imageUrl: item.imageUrl,
        };

        await createBookmark(bookmark);
        imported++;
      }

      toast({
        title: "Import complete",
        description: `Imported ${imported} bookmarks. ${skipped > 0 ? `Skipped ${skipped} duplicates.` : ""}`,
      });

      window.dispatchEvent(new CustomEvent("bookmarks-updated"));
      setImportDialogOpen(false);
    } catch (error) {
      console.error("JSON import error:", error);
      toast({
        title: "Import failed",
        description: error instanceof Error ? error.message : "Invalid JSON file",
        variant: "destructive",
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handlePocketCSVImport = async (file: File) => {
    try {
      setIsImporting(true);
      const text = await file.text();

      Papa.parse<PocketCSVRow>(text, {
        header: true,
        skipEmptyLines: true,
        complete: async (results) => {
          let imported = 0;
          let skipped = 0;

          for (const row of results.data) {
            if (!row.url) continue;

            // Check if bookmark already exists
            const existing = await getBookmarkByUrl(row.url);
            if (existing) {
              skipped++;
              continue;
            }

            const tags = row.tags
              ? row.tags
                  .split(/[\s,]+/)
                  .map((t) => t.trim())
                  .filter(Boolean)
              : [];

            const bookmark: Bookmark = {
              id: nanoid(),
              url: row.url,
              title: row.title || row.url,
              description: row.excerpt,
              tags,
              createdAt: row.time_added
                ? new Date(parseInt(row.time_added) * 1000).toISOString()
                : new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };

            await createBookmark(bookmark);
            imported++;
          }

          toast({
            title: "Import complete",
            description: `Imported ${imported} bookmarks from Pocket. ${skipped > 0 ? `Skipped ${skipped} duplicates.` : ""}`,
          });

          window.dispatchEvent(new CustomEvent("bookmarks-updated"));
          setImportDialogOpen(false);
        },
        error: (error) => {
          throw error;
        },
      });
    } catch (error) {
      console.error("Pocket CSV import error:", error);
      toast({
        title: "Import failed",
        description: "Invalid Pocket CSV file",
        variant: "destructive",
      });
      setIsImporting(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileName = file.name.toLowerCase();

    if (fileName.endsWith(".json")) {
      await handleJSONImport(file);
    } else if (fileName.endsWith(".csv")) {
      await handlePocketCSVImport(file);
    } else {
      toast({
        title: "Invalid file type",
        description: "Please select a JSON or CSV file",
        variant: "destructive",
      });
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Import Bookmarks</DialogTitle>
          <DialogDescription>
            Import bookmarks from JSON or Pocket CSV export.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Select file to import</Label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.csv"
              onChange={handleFileSelect}
              disabled={isImporting}
              className="hidden"
            />

            <div className="grid grid-cols-2 gap-4">
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={isImporting}
                className="h-32 flex flex-col gap-2"
              >
                {isImporting ? (
                  <Loader2 className="h-8 w-8 animate-spin" />
                ) : (
                  <>
                    <FileJson className="h-8 w-8" />
                    <div className="text-center">
                      <div className="font-semibold">JSON</div>
                      <div className="text-xs text-muted-foreground">
                        Vaultmark export
                      </div>
                    </div>
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={isImporting}
                className="h-32 flex flex-col gap-2"
              >
                {isImporting ? (
                  <Loader2 className="h-8 w-8 animate-spin" />
                ) : (
                  <>
                    <FileText className="h-8 w-8" />
                    <div className="text-center">
                      <div className="font-semibold">Pocket CSV</div>
                      <div className="text-xs text-muted-foreground">
                        From getpocket.com
                      </div>
                    </div>
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="text-sm text-muted-foreground space-y-1">
            <p className="font-medium">Import notes:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Duplicate URLs will be skipped automatically</li>
              <li>JSON imports preserve all metadata including archives</li>
              <li>CSV imports support basic fields (url, title, tags)</li>
            </ul>
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            variant="outline"
            onClick={() => setImportDialogOpen(false)}
            disabled={isImporting}
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
