import { NextRequest, NextResponse } from "next/server";
import { JSDOM } from "jsdom";
import { Readability } from "@mozilla/readability";
import { getStorageProvider } from "@/lib/storage";
import type { ArchiveContent } from "@/lib/db/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60; // 60 seconds for archiving

interface ArchiveRequest {
  url: string;
  encrypt?: boolean;
  encryptionKey?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as ArchiveRequest;
    const { url, encrypt = false } = body;

    if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    // Validate URL
    let validUrl: URL;
    try {
      validUrl = new URL(url);
    } catch {
      return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
    }

    // Fetch the page
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; Vaultmark/1.0; +https://github.com/vaultmark)",
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      return NextResponse.json(
        { error: `Failed to fetch URL: ${response.statusText}` },
        { status: response.status }
      );
    }

    const html = await response.text();
    const dom = new JSDOM(html, { url });
    const reader = new Readability(dom.window.document);
    const article = reader.parse();

    if (!article) {
      return NextResponse.json(
        { error: "Failed to parse article content" },
        { status: 422 }
      );
    }

    // Build archive content object
    const archiveContent: ArchiveContent = {
      version: "1.0",
      url,
      retrievedAt: new Date().toISOString(),
      content: {
        title: article.title,
        byline: article.byline || undefined,
        siteName: article.siteName || validUrl.hostname,
        publishedTime: article.publishedTime || undefined,
        text: article.textContent,
        html: article.content,
        excerpt: article.excerpt,
      },
      assets: [],
    };

    // TODO: Optionally download and upload images if needed
    // For MVP, we'll just store the archive content

    let dataToUpload: string | ArchiveContent = archiveContent;

    // If encryption is enabled, encrypt the content
    if (encrypt) {
      // Note: In a real implementation, encryption would happen client-side
      // For now, we'll just note that it should be encrypted
      // The client should send already-encrypted data
      return NextResponse.json(
        {
          error:
            "Encryption should be performed client-side before sending to server",
        },
        { status: 400 }
      );
    }

    // Upload to IPFS
    try {
      const provider = getStorageProvider();
      const result = await provider.uploadJSON(dataToUpload);

      return NextResponse.json({
        cid: result.cid,
        url: result.url,
        provider: provider.name,
        size: JSON.stringify(archiveContent).length,
        title: article.title,
        excerpt: article.excerpt,
      });
    } catch (storageError) {
      console.error("Storage error:", storageError);
      return NextResponse.json(
        {
          error:
            storageError instanceof Error
              ? storageError.message
              : "Failed to upload to storage provider",
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Archive error:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to archive URL",
      },
      { status: 500 }
    );
  }
}
