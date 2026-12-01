# Admin Content Management

## Scope

Expand `/admin` from operations-only into a secure editor for Yoga, remedies, medicines, diseases, herbs, doshas, kits, and blog posts. Preserve the existing overview, orders, and subscriber tools. Include each record’s English/Hindi content, categories, relationships, metadata, and image fields. Shared site translations and homepage layout remain outside the editor.

## Build

1. **Central content store:** Add one typed content-records table keyed by collection and stable record ID, with the full record stored as structured JSON, publish status, and timestamps. Import the current static library and its bilingual overlays in idempotent batches, keeping existing IDs and links. Keep bundled defaults as a fallback if Cloud data cannot load.
2. **Secure admin editing:** Add searchable, paginated collection views and create/edit/archive actions. Use field-aware forms for text, bilingual fields, nested objects, and repeatable lists; provide a rich-text blog editor with preview. Keep existing IDs fixed so current detail links and relationships remain valid. Support publishing and unpublishing records.
3. **Images:** Add an admin-uploaded media library for content images and yoga-step images. Public visitors can view published media; only verified administrators can upload, replace, or remove it.
4. **Connect public pages:** Move list and detail pages, homepage content sections, and global search onto the shared content source. Apply the same records to dynamic titles, descriptions, structured data, and the sitemap, preserving language-prefixed detail URLs and herb-profile single-source behavior.
5. **Verify:** Check admin create/edit/publish/archive, existing records after import, Yoga changes across listing/detail/search, bilingual fields, and image rendering. Confirm unpublished content stays hidden and signed-out/ordinary accounts cannot write through direct requests.

## Technical details

- Use a public-schema migration with explicit Data API grants and RLS; published records are readable publicly, while all writes require the existing database-backed admin role. Do not derive admin access from email or client state.
- Create a public-read media bucket through the Storage API and enforce admin-only file mutations with storage-object policies.
- Keep content validation typed in the app, retain static fallbacks during rollout, and preserve the current orders/subscribers security rules.