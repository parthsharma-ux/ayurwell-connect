# Project Architecture Rules

- Keep herb profiles as the single source for herb guide cards, detail pages, and dynamic SEO; keep detail URLs language-prefixed so sitemap entries resolve to dedicated pages.
- Gate administration with the separate database-backed `user_roles` table and server-enforced policies; never trust client state, profile fields, or email checks for admin authorization.
- Store editable public collections in the typed `public.site_content` registry, with bundled data as fallback, so admin edits and visitor pages share records without changing stable IDs.
