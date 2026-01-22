import { extractDomain, truncate, formatRelativeTime } from "../lib/utils";

describe("Utility Functions", () => {
  describe("extractDomain", () => {
    test("extracts domain from URL", () => {
      expect(extractDomain("https://github.com/user/repo")).toBe("github.com");
      expect(extractDomain("http://example.com/path")).toBe("example.com");
    });

    test("removes www prefix", () => {
      expect(extractDomain("https://www.github.com")).toBe("github.com");
    });

    test("handles URLs without protocol", () => {
      expect(extractDomain("invalid-url")).toBe("");
    });

    test("handles subdomains", () => {
      expect(extractDomain("https://api.github.com")).toBe("api.github.com");
    });
  });

  describe("truncate", () => {
    test("truncates long strings", () => {
      const long = "This is a very long string that should be truncated";
      expect(truncate(long, 20)).toBe("This is a very long ...");
    });

    test("does not truncate short strings", () => {
      const short = "Short";
      expect(truncate(short, 20)).toBe("Short");
    });

    test("handles exact length", () => {
      const exact = "12345";
      expect(truncate(exact, 5)).toBe("12345");
    });
  });

  describe("formatRelativeTime", () => {
    test("formats today", () => {
      const today = new Date();
      expect(formatRelativeTime(today)).toBe("Today");
    });

    test("formats yesterday", () => {
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
      expect(formatRelativeTime(yesterday)).toBe("Yesterday");
    });

    test("formats days ago", () => {
      const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
      expect(formatRelativeTime(threeDaysAgo)).toBe("3 days ago");
    });

    test("formats weeks ago", () => {
      const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
      expect(formatRelativeTime(twoWeeksAgo)).toBe("2 weeks ago");
    });
  });
});
