# Header and theme final polish

- The public header has one administration sign-in CTA, linking to the existing localized protected administration login. Student registration remains available in the hero, course actions, registration page and contact CTA.
- The shared theme control is a single sun/moon button on the public site, login page and administration dashboard. It switches to the other resolved theme and stores the explicit preference using the existing provider. New visitors and existing system preferences still follow the device until a manual selection; the dropdown/system selection is no longer exposed.
- Office hours are hidden from the public footer and contact section. Stored office hours and existing administrative settings are retained without database or API changes.
- No dependency, environment, schema, middleware, authentication or animation changes.
- Verification: lint, typecheck, 202 unit tests, production build. The local Windows browser and MariaDB E2E still need verification before committing.

Check both languages, mobile and desktop headers, toggling and reloading, sign-in, registration from the hero and courses, contact page/footer, and the read-only release smoke and isolated E2E tests. Do not deploy until the checks pass.
