import { NextRequest, NextResponse } from "next/server";
import { JSDOM } from "jsdom";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface PreviewData {
  url: string;
  title?: string;
  description?: string;
  siteName?: string;
  faviconUrl?: string;
  imageUrl?: string;
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const url = searchParams.get("url");

    if (!url) {
      return NextResponse.json({ error: "URL parameter is required" }, { status: 400 });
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
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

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
    const dom = new JSDOM(html);
    const document = dom.window.document;

    // Extract metadata
    const getMetaContent = (name: string): string | null => {
      const selectors = [
        `meta[name="${name}"]`,
        `meta[property="${name}"]`,
        `meta[property="og:${name}"]`,
        `meta[name="twitter:${name}"]`,
      ];

      for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (element) {
          return element.getAttribute("content");
        }
      }
      return null;
    };

    const title =
      getMetaContent("title") ||
      getMetaContent("og:title") ||
      getMetaContent("twitter:title") ||
      document.querySelector("title")?.textContent ||
      validUrl.hostname;

    const description =
      getMetaContent("description") ||
      getMetaContent("og:description") ||
      getMetaContent("twitter:description") ||
      "";

    const siteName =
      getMetaContent("og:site_name") ||
      getMetaContent("application-name") ||
      validUrl.hostname;

    const imageUrl =
      getMetaContent("image") ||
      getMetaContent("og:image") ||
      getMetaContent("twitter:image") ||
      "";

    // Try to find favicon
    let faviconUrl = "";
    const faviconLink =
      document.querySelector('link[rel="icon"]') ||
      document.querySelector('link[rel="shortcut icon"]');

    if (faviconLink) {
      const href = faviconLink.getAttribute("href");
      if (href) {
        faviconUrl = new URL(href, url).toString();
      }
    } else {
      // Default to /favicon.ico
      faviconUrl = `${validUrl.protocol}//${validUrl.host}/favicon.ico`;
    }

    const previewData: PreviewData = {
      url,
      title,
      description,
      siteName,
      faviconUrl,
      imageUrl,
    };

    return NextResponse.json(previewData);
  } catch (error) {
    console.error("Preview error:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to fetch preview",
      },
      { status: 500 }
    );
  }
}
