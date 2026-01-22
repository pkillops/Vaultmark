# Vaultmark Architecture

This document explains the architecture and design decisions behind Vaultmark.

## Overview

Vaultmark is a **decentralized, offline-first bookmark manager** built with Next.js. It stores all data locally in IndexedDB and optionally archives page content to IPFS.

## Core Principles

### 1. Offline-First

The app works completely offline for core features:

- **Local Storage**: All bookmarks stored in IndexedDB
- **Client-Side Search**: MiniSearch runs entirely in the browser
- **No Required Backend**: Can function without any server
- **Progressive Enhancement**: Network features (archiving) layer on top

### 2. Data Ownership

Users own their data:

- **No Account Required**: Fully functional without login
- **Export Anytime**: Complete JSON export with all metadata
- **Import Anywhere**: Portable between devices via JSON
- **Optional Encryption**: Client-side encryption before upload

### 3. Extensibility

The codebase is designed to be extended:

- **Pluggable Storage Providers**: Swap IPFS providers easily
- **Modular Components**: Composable React components
- **Type-Safe**: Full TypeScript coverage
- **Clean Abstractions**: Clear separation of concerns

## Architecture Layers

```
┌─────────────────────────────────────────┐
│          UI Layer (React)               │
│  ┌──────────┐  ┌──────────┐             │
│  │Components│  │  Dialogs │             │
│  └──────────┘  └──────────┘             │
└─────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────┐
│      State Management (Zustand)         │
│  - UI State                             │
│  - Filters                              │
│  - Selected Items                       │
└─────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────┐
│       Business Logic Layer              │
│  ┌─────────┐  ┌──────────┐  ┌────────┐ │
│  │ Search  │  │ Crypto   │  │ Export │ │
│  └─────────┘  └──────────┘  └────────┘ │
└─────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────┐
│         Data Layer (Dexie)              │
│  - IndexedDB Tables                     │
│  - Queries & Mutations                  │
│  - Migrations                           │
└─────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────┐
│      Storage Layer (Browser)            │
│          IndexedDB                      │
└─────────────────────────────────────────┘
```

## Key Subsystems

### 1. Database Layer (lib/db)

**Technology**: Dexie.js wrapping IndexedDB

**Design**:
- `VaultmarkDatabase` class extends Dexie
- Type-safe table definitions
- Helper functions for common operations
- Auto-updating tag counts

**Schema**:

```typescript
bookmarks: {
  id (PK), url (indexed), title, tags (multi-entry),
  createdAt, updatedAt, archived.status, archived.cid
}

tags: {
  id (PK), name (indexed), count, createdAt
}

archiveJobs: {
  id (PK), bookmarkId, status, createdAt, updatedAt
}

settings: {
  id (PK), encryptionEnabled, theme, etc.
}
```

**Why Dexie?**
- Reactive queries via dexie-react-hooks
- Clean TypeScript support
- Handles migrations automatically
- Better IndexedDB API

### 2. Search System (lib/search)

**Technology**: MiniSearch

**Features**:
- Full-text search across title, description, tags, notes
- Filter syntax parsing (`tag:`, `site:`, `has:`)
- Fuzzy matching
- Prefix search
- Weighted fields (title: 2x, tags: 1.5x)

**Search Flow**:
1. Parse query for filters
2. Apply filters (tags, site, archive status)
3. If text query exists, run MiniSearch
4. Sort by relevance or date
5. Return filtered results

**Why MiniSearch?**
- Lightweight (< 10KB)
- Fast indexing and search
- Works offline
- Good autocomplete support

### 3. Storage Provider Abstraction (lib/storage)

**Design Pattern**: Strategy Pattern

```typescript
interface StorageProvider {
  name: string;
  uploadJSON(data: unknown): Promise<UploadResult>;
  uploadBlob(blob: Blob, filename?: string): Promise<UploadResult>;
  pin?(cid: string): Promise<void>;
  getGatewayUrl(cid: string): string;
}
```

**Implementations**:
- `Web3StorageProvider`: Uses web3.storage API
- `LighthouseProvider`: Uses Lighthouse API
- Extensible to others (Pinata, NFT.Storage, etc.)

**Factory Pattern**:
```typescript
getStorageProvider() → reads .env → creates provider
```

**Why This Design?**
- Easy to swap providers
- Test with mock provider
- Add new providers without changing code
- Environment-based configuration

### 4. Archiving Pipeline (app/api/archive)

**Flow**:
```
URL Input
  ↓
Fetch HTML
  ↓
Parse with Readability
  ↓
Build Archive Object
  ↓
[Optional] Encrypt
  ↓
Upload to IPFS
  ↓
Store CID in Bookmark
```

**Archive Object Format**:
```json
{
  "version": "1.0",
  "url": "...",
  "retrievedAt": "ISO timestamp",
  "content": {
    "title": "...",
    "byline": "...",
    "siteName": "...",
    "text": "readable text",
    "html": "cleaned HTML"
  },
  "assets": []
}
```

**Why Readability?**
- Mozilla-maintained
- Excellent article extraction
- Removes ads and clutter
- Preserves semantic structure

### 5. Encryption (lib/crypto)

**Technology**: Web Crypto API

**Algorithm**: AES-GCM with PBKDF2 key derivation

**Parameters**:
- Key size: 256-bit
- PBKDF2 iterations: 100,000
- Random salt (128-bit)
- Random IV (96-bit)

**Flow**:
```
Passphrase
  ↓
PBKDF2 (+ salt, 100k iterations)
  ↓
AES Key
  ↓
AES-GCM Encrypt (+ IV)
  ↓
Ciphertext (Base64)
```

**Storage**:
- Salt and IV stored with bookmark
- Passphrase never stored
- Decryption requires user passphrase

**Why Client-Side?**
- Zero-knowledge architecture
- Data encrypted before upload
- Server never sees plaintext
- User controls encryption key

### 6. State Management (lib/store)

**Technology**: Zustand

**State Structure**:
```typescript
{
  // UI State
  sidebarOpen: boolean
  selectedBookmark: Bookmark | null
  detailDrawerOpen: boolean
  addBookmarkDialogOpen: boolean
  importDialogOpen: boolean

  // Data
  bookmarks: Bookmark[]
  tags: Tag[]

  // Filters
  filters: {
    searchQuery: string
    selectedTags: string[]
    archiveStatus: "all" | "archived" | "not-archived"
    site?: string
  }
}
```

**Why Zustand?**
- Lightweight (< 1KB)
- No boilerplate
- TypeScript-first
- Easy testing
- No provider needed

### 7. Import/Export System

**Export Format**: JSON

Exports the entire bookmark array with all metadata:
```json
[
  {
    "id": "...",
    "url": "...",
    "title": "...",
    "tags": ["ai", "ml"],
    "archived": {
      "cid": "Qm...",
      "archivedAt": "...",
      "provider": "web3.storage"
    }
  }
]
```

**Import**:
- **JSON**: Full import with deduplication
- **Pocket CSV**: Parses CSV, maps fields, imports

**Deduplication**:
- Check URL before importing
- Skip duplicates
- Report skipped count

## Data Flow Examples

### Adding a Bookmark

```
User fills form
  ↓
React Hook Form validates (Zod schema)
  ↓
Create bookmark object (nanoid ID)
  ↓
db.bookmarks.add()
  ↓
IndexedDB write
  ↓
Trigger re-index (MiniSearch)
  ↓
Update tag counts
  ↓
UI reflects change (Dexie reactive query)
```

### Searching Bookmarks

```
User types in search bar
  ↓
Debounced (300ms) state update
  ↓
Parse search query (extract filters)
  ↓
Apply filters (tag, site, has:archive)
  ↓
Run MiniSearch on remaining bookmarks
  ↓
Sort by relevance/date
  ↓
Render filtered list
```

### Archiving a Bookmark

```
User clicks "Archive" button
  ↓
POST /api/archive with URL
  ↓
Server fetches HTML
  ↓
Readability extracts article
  ↓
Build archive JSON
  ↓
Upload to IPFS (via provider)
  ↓
Get CID
  ↓
Return to client
  ↓
Update bookmark.archived
  ↓
db.bookmarks.update()
  ↓
UI shows "View Archive" button
```

## Performance Considerations

### 1. Database Performance

- **Indexes**: url, tags (multi-entry), createdAt for fast queries
- **Bulk Operations**: Use `bulkAdd` for imports
- **Lazy Loading**: Could add pagination for 10k+ bookmarks

### 2. Search Performance

- **Indexing**: ~1ms per bookmark
- **Search**: < 10ms for most queries
- **Debouncing**: 300ms delay prevents excessive re-renders

### 3. UI Performance

- **React 19**: Automatic batching
- **Memoization**: useMemo for filtered results
- **Virtualization**: Could add for very long lists
- **Code Splitting**: Next.js automatic code splitting

## Security Considerations

### 1. XSS Prevention

- React escapes by default
- No `dangerouslySetInnerHTML` without sanitization
- CSP headers recommended

### 2. URL Validation

- All URLs validated before fetch
- Timeout on fetches (30s)
- User-Agent header identifies bot

### 3. API Key Protection

- API keys server-side only
- Never exposed to client
- Environment variables

### 4. Encryption

- Client-side only (zero-knowledge)
- Strong key derivation (PBKDF2)
- Random salts/IVs
- No key storage

## Future Architecture Improvements

### 1. Service Worker

Add offline archiving queue:
```
Archive Request → Queue → Background Sync → IPFS
```

### 2. CRDT for Sync

Use IPFS + CRDT for multi-device sync:
```
Device A → IPFS (Bookmark Update)
  ↓
Device B ← IPFS (Auto-merge with CRDT)
```

### 3. Background Archive Jobs

Implement proper job queue:
```
ArchiveJob (queued) → Worker → (fetching) →
  (parsed) → (uploading) → (pinned) → (complete)
```

### 4. Progressive Web App

Add PWA manifest + service worker for:
- Install to home screen
- Offline functionality
- Background sync

### 5. WebRTC Sync

P2P sync between devices:
```
Device A ←→ WebRTC ←→ Device B
```

## Technology Choices

### Why Next.js?

- **SSR/SSG**: Could add marketing pages
- **API Routes**: Built-in backend
- **App Router**: Modern React patterns
- **TypeScript**: First-class support
- **Deployment**: Easy Vercel deploy

### Why IndexedDB?

- **Storage Quota**: Up to 60% of disk
- **Structured Data**: Better than localStorage
- **Indexed Queries**: Fast lookups
- **Transactions**: ACID guarantees
- **Browser Support**: 96%+ global

### Why IPFS?

- **Decentralized**: No single point of failure
- **Content-Addressed**: CID guarantees integrity
- **Permanent**: Data persists on network
- **Accessible**: Public gateways available

## Testing Strategy

### Unit Tests
- Search filter parsing
- Encryption/decryption
- Storage provider interface

### Integration Tests
- Database operations
- Import/export flow

### E2E Tests (Future)
- Add bookmark
- Archive bookmark
- Search and filter

## Deployment

### Development
```bash
pnpm dev  # localhost:3000
```

### Production Build
```bash
pnpm build
pnpm start
```

### Deployment Platforms
- **Vercel**: Recommended (zero config)
- **Netlify**: Works with Next.js
- **Docker**: Self-hosted option
- **Static Export**: `next export` for static hosting

### Environment Variables
Required for archiving:
```
STORAGE_PROVIDER=web3.storage
STORAGE_API_KEY=<your-key>
IPFS_GATEWAY=https://dweb.link/ipfs/
NEXT_PUBLIC_IPFS_GATEWAY=https://dweb.link/ipfs/
```

## Conclusion

Vaultmark's architecture prioritizes:
1. **User ownership** of data
2. **Offline-first** functionality
3. **Extensibility** for future features
4. **Type safety** with TypeScript
5. **Clean abstractions** for maintainability

The codebase is structured to be easy to understand, extend, and deploy.
