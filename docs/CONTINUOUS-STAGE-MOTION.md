# Continuous stage strip and mobile motion
The stage strip moves continuously back and forth at 52 CSS pixels/second while
visible. Its fractional position is retained between animation frames; edges are
reflected instead of reset. No pause icon or duplicate cards. No visible button, text or pause icon in normal use. A visually hidden pause/resume action is available to assistive technology and becomes visible only when keyboard-focused. Automatic movement pauses on hover, focus, touch/drag, offscreen, hidden tab, intro overlay and reduced-motion preference. Touch interaction pauses until the strip leaves view; horizontal wheel interaction resumes after a short idle period unless explicitly paused. Stage links are unchanged.

The mobile card entrance is more distinct (16px sideways, 24px vertical and
subtle scale/opacity). Word motion uses translation and opacity instead of blur
on mobile. Staggered alignment remains stable. No database, API, SEO, security,
content or dependency changes. Verify real mobile visuals on the user's site.
