# Performance final polish
Local mobile Lighthouse report: Performance 77, Accessibility 100,
Best Practices 100, SEO 69; FCP 2.1s, LCP 4.9s, TBT 210ms, CLS 0.
The only reported SEO failure is blocked indexing; preserve the local
SITE_INDEXING_ENABLED=false setting. Enable indexing only on the approved
live HTTPS origin following deployment validation.

Changes:
- Existing approved photos retain their originals and same composition.
  Responsive static WebP widths 480/800/1120 (only when smaller than original)
  are selected using picture/source and accurate display-size hints. The
  initial hero is discoverable in server-rendered markup with eager loading;
  below-fold images retain lazy loading. No on-demand resizing service,
  media API, permission, DB storage or Hostinger dependency change.
- Same local WOFF2 fonts, now through Next's local font loader and preload.
- Automatic mobile first-visit cinematic intro runs for 1.7s instead of
  3.1s; desktop intro and explicit replay remain 3.1s. The original
  illustration, sequences, skip, session preference and reduced-motion
  behavior remain. Hero word stagger is shorter and readable, no animated
  text blur. The continuous stage ticker is unchanged.
- Registration/inquiry form code loads on demand, with the existing
  modal, API endpoints, fields, consent and lock behavior unchanged.

Verification: lint, TypeScript, 236 unit tests and production build pass
in development workspace. Responsive asset tests verify genuine WebP,
widths, smaller byte sizes and no private-media transformation.
Actual application/browser tests with the local MariaDB and measured
Lighthouse scores remain necessary; no score guarantee. Use clean URL
without tracking query, production server, same mobile emulation, fresh
session, 3 runs (record median), then desktop. Verify forms, animation,
language/theme, font and images. Security advice under Best Practices
is not a failed score; no changes to CSP, HSTS, COOP or Trusted Types
were made here. Review on the actual hosting environment separately.
