import { parseSearchQuery } from "../lib/search";

describe("Search Filter Parsing", () => {
  test("parses basic search query", () => {
    const result = parseSearchQuery("hello world");
    expect(result.query).toBe("hello world");
    expect(result.filters.tags).toEqual([]);
    expect(result.filters.site).toBeUndefined();
    expect(result.filters.hasArchive).toBeUndefined();
  });

  test("parses tag filter", () => {
    const result = parseSearchQuery("search term tag:ai");
    expect(result.query).toBe("search term");
    expect(result.filters.tags).toEqual(["ai"]);
  });

  test("parses multiple tag filters", () => {
    const result = parseSearchQuery("tag:ai tag:productivity machine learning");
    expect(result.query).toBe("machine learning");
    expect(result.filters.tags).toEqual(["ai", "productivity"]);
  });

  test("parses site filter", () => {
    const result = parseSearchQuery("site:github.com open source");
    expect(result.query).toBe("open source");
    expect(result.filters.site).toBe("github.com");
  });

  test("parses has:archive filter", () => {
    const result = parseSearchQuery("has:archive important articles");
    expect(result.query).toBe("important articles");
    expect(result.filters.hasArchive).toBe(true);
  });

  test("parses combined filters", () => {
    const result = parseSearchQuery(
      "machine learning tag:ai site:arxiv.org has:archive"
    );
    expect(result.query).toBe("machine learning");
    expect(result.filters.tags).toEqual(["ai"]);
    expect(result.filters.site).toBe("arxiv.org");
    expect(result.filters.hasArchive).toBe(true);
  });

  test("handles case-insensitive filters", () => {
    const result = parseSearchQuery("TAG:AI SITE:GitHub.com HAS:ARCHIVE");
    expect(result.filters.tags).toEqual(["ai"]);
    expect(result.filters.site).toBe("github.com");
    expect(result.filters.hasArchive).toBe(true);
  });

  test("trims whitespace from query", () => {
    const result = parseSearchQuery("  tag:ai   site:github.com   query  ");
    expect(result.query).toBe("query");
  });

  test("handles empty query", () => {
    const result = parseSearchQuery("");
    expect(result.query).toBe("");
    expect(result.filters.tags).toEqual([]);
  });

  test("handles only filters", () => {
    const result = parseSearchQuery("tag:ai site:github.com");
    expect(result.query).toBe("");
    expect(result.filters.tags).toEqual(["ai"]);
    expect(result.filters.site).toBe("github.com");
  });
});
