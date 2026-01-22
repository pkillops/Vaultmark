"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { nanoid } from "nanoid";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { useAppStore } from "@/lib/store";
import { createBookmark } from "@/lib/db";
import type { Bookmark } from "@/lib/db/types";

const bookmarkSchema = z.object({
  url: z.string().url("Please enter a valid URL"),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  tags: z.string().optional(),
  notes: z.string().optional(),
});

type BookmarkFormData = z.infer<typeof bookmarkSchema>;

export function AddBookmarkDialog() {
  const { addBookmarkDialogOpen, setAddBookmarkDialogOpen } = useAppStore();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingPreview, setIsFetchingPreview] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<BookmarkFormData>({
    resolver: zodResolver(bookmarkSchema),
  });

  const urlValue = watch("url");

  const fetchPreview = async () => {
    if (!urlValue) return;

    try {
      setIsFetchingPreview(true);
      const response = await fetch(`/api/preview?url=${encodeURIComponent(urlValue)}`);

      if (response.ok) {
        const data = await response.json();
        if (data.title) setValue("title", data.title);
        if (data.description) setValue("description", data.description);
      }
    } catch (error) {
      console.error("Failed to fetch preview:", error);
    } finally {
      setIsFetchingPreview(false);
    }
  };

  const onSubmit = async (data: BookmarkFormData) => {
    try {
      setIsLoading(true);

      const tags = data.tags
        ? data.tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
        : [];

      const bookmark: Bookmark = {
        id: nanoid(),
        url: data.url,
        title: data.title,
        description: data.description,
        tags,
        notes: data.notes,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await createBookmark(bookmark);

      toast({
        title: "Bookmark saved",
        description: "Your bookmark has been saved successfully.",
      });

      reset();
      setAddBookmarkDialogOpen(false);

      // Trigger a refetch
      window.dispatchEvent(new CustomEvent("bookmarks-updated"));
    } catch (error) {
      console.error("Failed to save bookmark:", error);
      toast({
        title: "Error",
        description: "Failed to save bookmark. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={addBookmarkDialogOpen} onOpenChange={setAddBookmarkDialogOpen}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add Bookmark</DialogTitle>
          <DialogDescription>
            Save a new bookmark to your collection.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="url">URL</Label>
            <div className="flex gap-2">
              <Input
                id="url"
                placeholder="https://example.com"
                {...register("url")}
                className="flex-1"
              />
              <Button
                type="button"
                variant="outline"
                onClick={fetchPreview}
                disabled={isFetchingPreview || !urlValue}
              >
                {isFetchingPreview ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Fetch"
                )}
              </Button>
            </div>
            {errors.url && (
              <p className="text-sm text-destructive">{errors.url.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" placeholder="Page title" {...register("title")} />
            {errors.title && (
              <p className="text-sm text-destructive">{errors.title.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Short description"
              {...register("description")}
              rows={2}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="tags">Tags</Label>
            <Input
              id="tags"
              placeholder="ai, productivity, design (comma separated)"
              {...register("tags")}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Personal notes"
              {...register("notes")}
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                reset();
                setAddBookmarkDialogOpen(false);
              }}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Bookmark
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
