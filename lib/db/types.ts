export type ArchiveStatus =
  | "queued"
  | "fetching"
  | "parsed"
  | "uploading"
  | "pinned"
  | "complete"
  | "failed";

export interface ArchivedContent {
  cid?: string;
  archivedAt?: string;
  provider?: string;
  status?: ArchiveStatus;
  error?: string;
  dealStatus?: string;
}

export interface Bookmark {
  id: string;
  url: string;
  title: string;
  description?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  archived?: ArchivedContent;
  notes?: string;
  faviconUrl?: string;
  siteName?: string;
  excerpt?: string;
  imageUrl?: string;
}

export interface Tag {
  id: string;
  name: string;
  count: number;
  createdAt: string;
}

export interface ArchiveJob {
  id: string;
  bookmarkId: string;
  status: ArchiveStatus;
  attempts: number;
  createdAt: string;
  updatedAt: string;
  lastError?: string;
}

export interface AppSettings {
  id: string;
  encryptionEnabled: boolean;
  encryptionSalt?: string;
  encryptionIv?: string;
  kdfParams?: {
    iterations: number;
    algorithm: string;
  };
  readerFontSize?: "small" | "medium" | "large";
  theme?: "light" | "dark" | "auto";
}

export interface ArchiveContent {
  version: string;
  url: string;
  retrievedAt: string;
  content: {
    title?: string;
    byline?: string;
    siteName?: string;
    publishedTime?: string;
    text?: string;
    html?: string;
    excerpt?: string;
  };
  assets?: Array<{
    type: string;
    url: string;
    cid?: string;
  }>;
}
