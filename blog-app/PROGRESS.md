# Frontend progress

## 2026-12-16 — Phase 2.5

Added a responsive reading layout, topic filters, light and dark themes, illustrated account pages, author controls and administrator charts with category creation. Article content remains text. The editor and reader support headings, emphasis and inline code with a shared preview renderer. Existing Markdown-like punctuation may now display as formatting.

Seven React tests passed. Edge checks used the live empty feed and mocked populated views for articles, authoring and analytics. Check category creation and PDF export with a live administrator before release.

## 2026-12-16 - Phase 3 publishing

New articles default to private drafts. My articles groups drafts, private and public articles. Readers can follow stable slugs or numeric links. Restricted covers use authenticated requests. Use the backend with migration 004 and publication routes before enabling this editor.

Nine React tests passed. The production build succeeded with existing Browserslist and html2pdf source map warnings. Edge at 390px passed a simulated draft, library, edit and publish journey. Revision history and scheduling remain pending.

## Profile editing

Profiles open in view mode. Editing sends only name and optional bio, preserves the session and keeps login email read-only. Deploy the matching API first. All 11 React tests passed and the build succeeded with the existing html2pdf.js source map warning.
