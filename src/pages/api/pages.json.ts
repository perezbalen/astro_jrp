import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { booksCatalog, bookUrl, getVisibleBooks } from "@/utils/books";
import { shouldShowContent } from "@/utils/markdown";

export const GET: APIRoute = async () => {
  try {
    const [pages, books] = await Promise.all([getCollection("pages"), getVisibleBooks()]);
    const isDev = import.meta.env.DEV;
    const visiblePages = pages.filter((page: any) => {
      return !page.data.noIndex && shouldShowContent(page, isDev);
    });

    const pageResults = visiblePages.map((page: any) => ({
      id: page.id,
      title: page.data.title,
      description: page.data.description || "",
      url: `/${page.id}`,
      type: "page" as const,
      lastModified: page.data.lastModified?.toISOString(),
    }));

    const result = [
      ...pageResults,
      { id: "libros", ...booksCatalog, type: "page" as const },
      ...books.map(book => ({
        id: `libros/${book.id}`,
        title: book.data.title,
        description: book.data.description ?? "",
        url: bookUrl(book.id),
        type: "page" as const,
      })),
    ];

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: "Failed to fetch pages" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
