# Frontend progress

## 2026-12-16 — Phase 2.5

Added a responsive reading layout, topic filters, light and dark themes, illustrated account pages, author controls and administrator charts with category creation. Article content remains text. The editor and reader support headings, emphasis and inline code with a shared preview renderer. Existing Markdown-like punctuation may now display as formatting.

Seven React tests passed. Edge checks used the live empty feed and mocked populated views for articles, authoring and analytics. Check category creation and PDF export with a live administrator before release.

## 2026-12-16 - Phase 3 publishing

New articles default to private drafts. My articles groups drafts, private and public articles. Readers can follow stable slugs or numeric links. Restricted covers use authenticated requests. Use the backend with migration 004 and publication routes before enabling this editor.

Nine React tests passed. The production build succeeded with existing Browserslist and html2pdf source map warnings. Edge at 390px passed a simulated draft, library, edit and publish journey. Revision history and scheduling remain pending.

## Profile editing

Profiles open in view mode. Editing sends only name and optional bio, preserves the session and keeps login email read-only. Deploy the matching API first. All 11 React tests passed and the build succeeded with the existing html2pdf.js source map warning.

## 2026-12-17 - Reader interests and saved articles

Choose topics at registration or in Edit profile. Clear all to restore every topic. Save for later on an article adds it to Saved. The list supports removal and pagination. Requires API migration 005. All 14 React tests passed. Production build passed with the existing html2pdf source map warning. Edge at 390px displayed all 14 local categories and allowed multiple selections without horizontal overflow.

## 2026-12-17 - Navigation alignment

The search field shrinks on desktop. On smaller screens reader links move together while Sign out stays at the top right. Edge verified 13 widths from 320 to 1440 pixels for guests, members and admins. All 14 tests and production build passed with the existing PDF source map warning.

## 2026-12-17 - Pending frontend files

Preserved the legacy editor theme and update notifications, session storage helpers and expired token cleanup. Active routes still use the current editor and API client. All 14 React tests passed, the session helper round trip passed and the build succeeded with the existing PDF source map warning.

## 2026-12-17 - Add scheduled publishing, revision recovery and article management

Compare previous text and restore into the editor before saving. Schedule public release with a UTC preview. Stale saves preserve the text. Added comment deletion, cover replacement and dashboard topic editing and empty category deletion. All 15 React tests passed. Build passed with the existing PDF source map warning.

## 2026-12-17 - Integrate opt-in Spring AI writing suggestions with quotas and author review

The editor offers ten writing tasks with side-by-side review, discard, acceptance, undo and recent usage. Category and tag ideas are advisory. All 17 tests passed and production build passed with the existing PDF source map warning.

## 2026-12-17 - Queue private AI cover previews with explicit attachment and expiry

Open Change cover on a saved article to request a preview, resume the latest job or explicitly attach a generated image. 18 React tests passed and production build succeeded with the existing PDF source map warning. The separate development server has not been refreshed.

## 2026-12-17 - Add personalized discovery, hybrid search and article chat with verified citation numbers

The signed-in Discover page supports recommendations, text search, optional semantic search, numbered source links and follow-up questions. Public article authors can index with consent. All 21 tests passed. Production build completed with the existing PDF warning. Edge checked the built app with mock responses at 320, 390, 768 and 1280 pixels. Local development servers were not redeployed.

## 2026-12-17 - Connect InkMind to OpenAI with explicit author review and request safeguards

Added five title choices, selected passage editing, tone, continuation, SEO, tag and category suggestions, article-based cover consent and related articles. No provider credentials or direct provider calls in React. All 24 tests passed and production build succeeded with the existing PDF source map warning. Use the updated backend and frontend together.
