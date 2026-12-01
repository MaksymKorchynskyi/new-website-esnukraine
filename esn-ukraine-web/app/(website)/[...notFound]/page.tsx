import { notFound } from 'next/navigation';

/**
 * Catch-all for URLs that match no other route. The app has two root layouts
 * ((website) and studio) and no app/layout.tsx, so without this route Next.js
 * answers unknown URLs with its bare built-in 404 page. Sending them here instead
 * renders (website)/not-found.tsx inside the site layout (header, footer, fonts),
 * still with a 404 status.
 *
 * Every more specific route (pages, /studio, /api, metadata files, files in
 * /public) and every redirect in next.config.ts still wins over a catch-all.
 *
 * Nothing is prerendered; an unknown URL is rendered on its first request and then
 * cached like the 404s of /news/[slug] and /events/[slug]. (dynamicParams = false
 * would skip the render, but Next.js then falls back to the bare built-in page.)
 */
export function generateStaticParams(): { notFound: string[] }[] {
  return [];
}

export default function CatchAllNotFound() {
  notFound();
}
