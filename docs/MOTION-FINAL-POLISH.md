# Motion final polish
Follow-up to the responsive UI patch only. No schema, backend, SEO, security, content, or dependency changes.

- Remove the stage-strip pause button entirely. One automatic glide takes 4.2 seconds; it stops upon interaction, leaving the normal swipe/keyboard-accessible track. Reduced motion disables automatic movement.
- The value, course and stage cards now alternate start/end on all widths. Mobile offsets are only 12px, inside the usual 16px page gutters, and apply only while the card is pending. The settled and focus states return to zero; reduced motion remains supported.
- Check both languages, 320/390/430/768px, and desktop after a production build. Scroll into view and wait for the animation to settle; text and card edges should stay within the page. Confirm stage links and manual horizontal scrolling still work. Browser verification is required on the user's device.
