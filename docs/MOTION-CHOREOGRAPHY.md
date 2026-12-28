# Motion choreography
Cumulative follow-up to the previous motion patch. No database, security, SEO,
API, privacy, content, dependency, or routing change.

- Word animation starts when the text enters view, after the intro closes, not
  during the logo overlay. Headline words run in order, then supporting text.
  About copy and values headings also use this effect; the original words and
  wrapping are preserved. No-js and reduced-motion states remain readable.
- Reveal animations are triggered by intersection and finish at the stable
  layout. On mobile, alternating value, program and course cards are actually
  aligned on opposing sides (26px difference), independent of movement.
  Grid dimensions and gutters prevent horizontal page overflow.
- Stage cards have explicit, nonshrinking widths, so the strip has real scroll
  travel when there are enough stages. A 4.5s visible sweep starts on entry
  and can run again after leaving and re-entering the viewport; no endless
  autoplay and no pause icon. Horizontal touch/wheel/focus interaction stops
  automatic movement; manual navigation remains. Reduced motion respected.

Browser verification: hard reload the production page; wait through the logo.
Observe the title, scroll into the stage strip, then scroll out and back.
At 320/390/430px check alternating alignment and full card text. Test both
languages and both themes. Check reduced-motion setting if motion is absent.
Browser verification on the actual site remains required.
