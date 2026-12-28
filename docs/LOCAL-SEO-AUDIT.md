# Local SEO audit before deployment

The default local/review behavior remains noindex; it is not an authentication control. To test release-style metadata without using the production domain, set a temporary shell variable and bind the development machine's production build to loopback only. Do not store this flag in .env or configure it on Hostinger.

In PowerShell, from the project root with APP_BASE_URL=http://localhost:3000 and SITE_INDEXING_ENABLED=false in .env:

1. Stop any previous server (Ctrl+C). Run npm run lint, npm run typecheck, npm test and npm run build.
2. Start: `$env:SITE_LOCAL_SEO_AUDIT="true"` then `npm run start -- --hostname 127.0.0.1`.
3. In another terminal, run `node scripts/seo-audit-local.mjs`. Open http://localhost:3000/ar and /en in an InPrivate window and run mobile Lighthouse (navigation).
4. Stop the audit server (Ctrl+C) and run `Remove-Item Env:SITE_LOCAL_SEO_AUDIT` in the same terminal. Restart normally and run the existing release smoke check (which intentionally expects noindex in preview mode).

Admin, auth/administrative APIs, registration pages and filtered search still retain their original indexing restrictions. No changes to access control or database.

After launch approval, set APP_BASE_URL to the actual HTTPS domain and SITE_INDEXING_ENABLED=true in Hostinger's runtime configuration. Do not set SITE_LOCAL_SEO_AUDIT on the host. Verify the live metadata, robots.txt, sitemap.xml, redirects, authentication denial and Lighthouse using the domain. Submit the actual sitemap to Search Console. Lighthouse does not guarantee search rankings.

Performance: the main hero image (static WebP or approved uploaded image) is now given a high fetch priority. Other images are unchanged. The precise LCP element and forced-reflow source must still be confirmed in a new Lighthouse report.
