import type { APIRoute } from "astro";

export const GET: APIRoute = ({ site }) => {
  // The sitemap file lands at the dist root, but the deployed base path (GitHub Pages'
  // /ej-nexus-portfolio/ subpath vs Vercel's /) still has to be part of its public URL.
  const sitemapUrl = new URL(`${import.meta.env.BASE_URL}sitemap-index.xml`, site);

  return new Response(
    `User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl.href}\n`,
    { headers: { "Content-Type": "text/plain; charset=utf-8" } }
  );
};
