# Vaultmark

A production-quality decentralized bookmark manager that stores bookmark metadata locally and optionally archives page content to IPFS via Filecoin/IPFS Cloud.

## Features

- **Local-first storage**: All bookmarks stored in IndexedDB for offline access
- **IPFS archiving**: Archive full page content to IPFS with multiple provider support
- **Full-text search**: Instant search with advanced filters (`tag:ai`, `site:github.com`, `has:archive`)
- **Import/Export**:
  - Export bookmarks as JSON
  - Import from JSON or Pocket CSV
- **Clean, modern UI**: Responsive design with dyslexia-friendly typography
- **Optional encryption**: Client-side encryption for archived content
- **Extensible architecture**: Pluggable storage provider system

## Tech Stack

### Frontend
- **Next.js 15** (App Router) with TypeScript
- **TailwindCSS** for styling
- **shadcn/ui** component patterns
- **Zustand** for state management
- **React Hook Form + Zod** for forms and validation
- **TanStack Query** for server state
- **Dexie.js** for IndexedDB
- **MiniSearch** for full-text search

### Backend
- **Next.js API Routes** for server endpoints
- **@mozilla/readability** for article extraction
- **JSDOM** for HTML parsing

### Storage
- **IndexedDB** for local data
- **IPFS** via multiple providers:
  - web3.storage
  - Lighthouse
  - (Extensible to others)

## Setup Instructions

### Prerequisites
- Node.js 20+
- pnpm (or npm/yarn)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd Vaultmark
```

2. Install dependencies:
```bash
pnpm install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` and add your settings:
```env
# Storage Provider (web3.storage or lighthouse)
STORAGE_PROVIDER=web3.storage

# Your IPFS provider API key
STORAGE_API_KEY=your_api_key_here

# IPFS Gateway URLs
IPFS_GATEWAY=https://dweb.link/ipfs/
NEXT_PUBLIC_IPFS_GATEWAY=https://dweb.link/ipfs/
```

### Getting API Keys

#### web3.storage
1. Visit https://web3.storage
2. Sign up for a free account
3. Create an API token
4. Add it to `STORAGE_API_KEY` in `.env`

#### Lighthouse
1. Visit https://lighthouse.storage
2. Sign up for an account
3. Generate an API key
4. Add it to `STORAGE_API_KEY` in `.env`
5. Set `STORAGE_PROVIDER=lighthouse` in `.env`

### Running the App

Development mode:
```bash
pnpm dev
```

Open http://localhost:3000 in your browser.

Production build:
```bash
pnpm build
pnpm start
```

## Usage Guide

### Adding Bookmarks

1. Click "Add Bookmark" in the sidebar
2. Paste a URL and click "Fetch" to auto-fill metadata
3. Add tags (comma-separated)
4. Add optional notes
5. Click "Save Bookmark"

### Archiving Content

1. Click the "Archive" button on any bookmark card
2. The app will:
   - Fetch the page content
   - Extract readable article text with Readability
   - Upload to IPFS
   - Save the CID to your bookmark

3. Click "View Archive" to see the archived content

### Searching

Use the search bar with these filters:

- **Keywords**: Just type normally
- **Tags**: `tag:ai tag:productivity`
- **Site**: `site:github.com`
- **Archive status**: `has:archive`

Examples:
```
machine learning tag:ai
site:nytimes.com has:archive
productivity tools tag:productivity
```

### Import/Export

**Export:**
1. Click "Export" in the sidebar
2. Download JSON file with all bookmarks

**Import from JSON:**
1. Click "Import" in the sidebar
2. Select your Vaultmark JSON export
3. Duplicates are automatically skipped

**Import from Pocket:**
1. Export your Pocket bookmarks as CSV from https://getpocket.com/export
2. Click "Import" in the sidebar
3. Select the Pocket CSV file

## Architecture Notes

### Offline-First Design

Vaultmark is built offline-first:
- All bookmarks stored in IndexedDB
- Full-text search runs entirely client-side
- Works without internet connection
- Archiving requires network (uploads to IPFS)

### Storage Provider Abstraction

The storage provider system is fully pluggable:

```typescript
interface StorageProvider {
  name: string;
  uploadJSON(data: unknown): Promise<UploadResult>;
  uploadBlob(blob: Blob, filename?: string): Promise<UploadResult>;
  pin?(cid: string): Promise<void>;
  getGatewayUrl(cid: string): string;
}
```

To add a new provider:
1. Create a new class in `lib/storage/providers/`
2. Implement the `StorageProvider` interface
3. Add it to the factory in `lib/storage/index.ts`

### Archiving Pipeline

When archiving a URL:
1. **Fetch**: Download HTML content
2. **Parse**: Extract article with Readability
3. **Build**: Create archive JSON object
4. **Encrypt** (optional): Client-side encryption
5. **Upload**: Send to IPFS provider
6. **Save**: Store CID in bookmark record

Archive format:
```json
{
  "version": "1.0",
  "url": "https://example.com",
  "retrievedAt": "2024-01-22T12:00:00Z",
  "content": {
    "title": "Article Title",
    "byline": "Author Name",
    "text": "Full article text...",
    "html": "<article>...</article>"
  }
}
```

### Database Schema

**Bookmarks**
- `id`: UUID
- `url`: String (indexed)
- `title`: String
- `description`: String
- `tags`: String[]
- `createdAt`: ISO timestamp
- `updatedAt`: ISO timestamp
- `archived`: { cid, archivedAt, provider, status }
- `notes`: String

**Tags**
- Auto-generated from bookmark tags
- Includes usage count

**ArchiveJobs** (for future background processing)
- Track archive status
- Handle retries

## Development

### Project Structure

```
├── app/
│   ├── api/           # API routes
│   │   ├── preview/   # URL preview endpoint
│   │   └── archive/   # Archiving endpoint
│   ├── globals.css    # Global styles
│   ├── layout.tsx     # Root layout
│   └── page.tsx       # Main app page
├── components/
│   ├── ui/            # shadcn/ui components
│   ├── bookmarks/     # Bookmark-related components
│   ├── search/        # Search components
│   └── import-export/ # Import/export dialogs
├── lib/
│   ├── db/            # Dexie database & types
│   ├── search/        # MiniSearch integration
│   ├── storage/       # Storage provider abstraction
│   ├── crypto/        # Encryption utilities
│   └── utils.ts       # Utility functions
└── tests/             # Test files
```

### Running Tests

```bash
pnpm test
```

### Code Quality

```bash
# Lint
pnpm lint

# Format
pnpm prettier --write .
```

## Roadmap / Future Features

- [ ] **Sync across devices**: Use IPFS for cross-device sync
- [ ] **Wallet authentication**: SIWE (Sign-In with Ethereum)
- [ ] **Collections/Folders**: Organize bookmarks into collections
- [ ] **Browser extension**: Quick-save from browser
- [ ] **Filecoin deals**: Long-term storage deals
- [ ] **Collaborative folders**: Share bookmark collections
- [ ] **Advanced archive options**:
  - Archive images and assets
  - PDF generation
  - Video transcription
- [ ] **Background sync**: Service worker for offline archiving
- [ ] **Mobile apps**: Native iOS/Android apps
- [ ] **Tags autocomplete**: Smart tag suggestions
- [ ] **Bulk operations**: Archive/delete multiple bookmarks
- [ ] **Reading list mode**: Dedicated reader view
- [ ] **Statistics dashboard**: Usage analytics

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues, questions, or contributions, please visit the GitHub repository.
