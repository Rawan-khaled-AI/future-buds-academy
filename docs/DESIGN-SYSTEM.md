# Design System & Visual Approval Plan
**Version:** 1.0 | **Status:** framework only; client logo available to developer but file and assets not yet reviewed here

No invented brand colors, images, typefaces or final layout. The academy requested formal professional marketing style, Emirati Arabic, English translation and real approved imagery. Use logo-derived palette after review.

## Tokens
Define semantic tokens for background, surface, elevated surface, foreground, muted foreground, border, primary, primary contrast, secondary/accent, focus, error, success, warning, disabled and shadows. Map tokens to light and dark values; system preference selects mode, explicit choice persisted locally. Approve contrast in each mode, logo treatment, imagery, focus and disabled states. Use CSS logical properties for RTL/LTR.

## Typography and spacing
Evaluate Cairo/Tajawal/Poppins or accessible equivalents based on approved logo and visual samples. Choose font weights and scales after client approval. Use consistent spacing/radii; define display, H1–H4, body, caption, labels; test long Arabic and English text without clipping. Optimize font loading.

## Components
Navigation/mobile menu, language/theme switch, buttons and links, course cards and filtering, teacher cards, testimonial text, contact actions, registration/inquiry fields, validation, consent, loading/error/empty states. Admin: sidebar/navigation, overview, tables, filtering/pagination, forms, status badges, dialogs, media uploader, publish/visibility controls. No unnecessary decorative labels. Motion restrained and reduced-motion supported.

## Approval sequence
1. Inspect original logo and approved photos; assess dimensions/usage permissions.
2. Present 1–2 visual directions with both themes, fonts and sample bilingual blocks.
3. Approve palette, text style and image choices; wireframe public routes and admin flows.
4. Review responsive prototype and approved copy; log feedback/revisions.
5. Implement shared components only after applicable design approval.
6. Test keyboard, contrast, form messages, RTL/LTR, system mode, reload and responsive widths before UAT.

## Pending assets
Actual logo file, approved course/academy images, teacher photos/bios if provided, official English name, translated text, approved testimonial identity/consent. Hide unavailable optional content and never invent it. Mockups use explicitly labeled synthetic data.
