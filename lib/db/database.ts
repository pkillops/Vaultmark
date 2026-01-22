import Dexie, { type EntityTable } from "dexie";
import type { Bookmark, Tag, ArchiveJob, AppSettings } from "./types";

export class VaultmarkDatabase extends Dexie {
  bookmarks!: EntityTable<Bookmark, "id">;
  tags!: EntityTable<Tag, "id">;
  archiveJobs!: EntityTable<ArchiveJob, "id">;
  settings!: EntityTable<AppSettings, "id">;

  constructor() {
    super("VaultmarkDB");

    this.version(1).stores({
      bookmarks:
        "id, url, title, createdAt, updatedAt, *tags, archived.status, archived.cid",
      tags: "id, name, count, createdAt",
      archiveJobs: "id, bookmarkId, status, createdAt, updatedAt",
      settings: "id",
    });
  }
}

export const db = new VaultmarkDatabase();

// Initialize default settings
export async function initializeSettings(): Promise<void> {
  const existingSettings = await db.settings.get("default");
  if (!existingSettings) {
    await db.settings.add({
      id: "default",
      encryptionEnabled: false,
      readerFontSize: "medium",
      theme: "auto",
    });
  }
}

// Helper functions for common operations
export async function getBookmarks(options?: {
  limit?: number;
  offset?: number;
  sortBy?: "createdAt" | "updatedAt";
  order?: "asc" | "desc";
}): Promise<Bookmark[]> {
  const { limit, offset = 0, sortBy = "createdAt", order = "desc" } = options || {};

  let collection = db.bookmarks.orderBy(sortBy);
  if (order === "desc") {
    collection = collection.reverse();
  }

  if (limit) {
    return collection.offset(offset).limit(limit).toArray();
  }

  return collection.offset(offset).toArray();
}

export async function getBookmarkById(id: string): Promise<Bookmark | undefined> {
  return db.bookmarks.get(id);
}

export async function getBookmarkByUrl(url: string): Promise<Bookmark | undefined> {
  return db.bookmarks.where("url").equals(url).first();
}

export async function createBookmark(bookmark: Bookmark): Promise<string> {
  await db.bookmarks.add(bookmark);
  await updateTagCounts();
  return bookmark.id;
}

export async function updateBookmark(
  id: string,
  updates: Partial<Bookmark>
): Promise<void> {
  await db.bookmarks.update(id, {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
  await updateTagCounts();
}

export async function deleteBookmark(id: string): Promise<void> {
  await db.bookmarks.delete(id);
  await db.archiveJobs.where("bookmarkId").equals(id).delete();
  await updateTagCounts();
}

export async function updateTagCounts(): Promise<void> {
  const bookmarks = await db.bookmarks.toArray();
  const tagCounts = new Map<string, number>();

  bookmarks.forEach((bookmark) => {
    bookmark.tags.forEach((tag) => {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    });
  });

  await db.tags.clear();
  const tagsToAdd: Tag[] = Array.from(tagCounts.entries()).map(([name, count]) => ({
    id: name.toLowerCase(),
    name,
    count,
    createdAt: new Date().toISOString(),
  }));

  if (tagsToAdd.length > 0) {
    await db.tags.bulkAdd(tagsToAdd);
  }
}

export async function getTags(): Promise<Tag[]> {
  return db.tags.orderBy("count").reverse().toArray();
}

export async function createArchiveJob(job: ArchiveJob): Promise<string> {
  await db.archiveJobs.add(job);
  return job.id;
}

export async function updateArchiveJob(
  id: string,
  updates: Partial<ArchiveJob>
): Promise<void> {
  await db.archiveJobs.update(id, {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

export async function getArchiveJobsByStatus(
  status: ArchiveJob["status"]
): Promise<ArchiveJob[]> {
  return db.archiveJobs.where("status").equals(status).toArray();
}

export async function getArchiveJobByBookmarkId(
  bookmarkId: string
): Promise<ArchiveJob | undefined> {
  return db.archiveJobs.where("bookmarkId").equals(bookmarkId).first();
}

export async function clearAllData(): Promise<void> {
  await db.bookmarks.clear();
  await db.tags.clear();
  await db.archiveJobs.clear();
}
