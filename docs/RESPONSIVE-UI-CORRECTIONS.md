# Responsive UI corrections
This patch layers on Final Release Review. No database, security, SEO, environment, API, routes, approved copy, images or dependency changes.

- Correct RTL reveal selector specificity: directional offsets only apply before entry finishes; mobile uses vertical movement only. Grid children can shrink and long copy wraps inside all cards.
- Restore the real educational-stage ticker with one set of real filter links. It scrolls only while visible, pauses on hover/focus, touch or wheel, and has a compact accessible pause/resume control only when motion is possible. Honors reduced motion. No cloned links or duplicate stages.
- Soften dark-mode amber in the stage strip and navigation underline while keeping high-contrast text.
- Remove adjacent duplicate home contact section. CTA still has registration, inquiry and all official social/contact icons. Footer retains official icons on the other pages where they are not already presented in the contact section. Contact page remains intact.
- Avoid repeating a subject name in a course card when its exact text is already contained in the title; show other labels in a wrapping metadata row. Does not modify the actual subject or stage associations.

Run lint, typecheck, unit tests and build. Browser-check 320/390/480/768/1440px on both languages and themes. Scroll past about, vision, mission, goals, cards; confirm no clipped text or horizontal page overflow, and directional reveal settles. Check ticker motion, pause/resume, touch and keyboard access, links and reduced-motion behavior. Confirm the contact CTA and modal APIs still work. Review Lighthouse again on production build. Browser/device test on the user's machine is necessary; local Chromium executable was unavailable in the editing environment. No database reset or import.
