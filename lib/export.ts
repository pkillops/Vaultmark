import { getBookmarks } from "./db";

export async function exportBookmarksAsJSON(): Promise<void> {
  try {
    const bookmarks = await getBookmarks();

    const dataStr = JSON.stringify(bookmarks, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });

    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `vaultmark-export-${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error("Export error:", error);
    throw new Error("Failed to export bookmarks");
  }
}
