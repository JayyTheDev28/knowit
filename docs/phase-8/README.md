# Phase 8 visual review

The local Chromium captures use illustrative test accounts. Production screens query the signed-in learner’s own data. The clips include a pointer overlay and adjusted frame timing.

| View | Desktop | Tablet | Phone |
| --- | --- | --- | --- |
| Progress | [Light](progress-desktop.webp) | [Dark](progress-tablet.webp) | [Dark](progress-phone.webp) |
| Achievements | [Dark](gallery-desktop.webp) | [Light](gallery-tablet.webp) | [Light](gallery-phone.webp) |
| Dashboard | [Light](desk-desktop.webp) | [Dark](desk-tablet.webp) | [Dark](desk-phone.webp) |

## Study activity and mastery

![Selecting dates, changing the chart interval and exploring mastery](charts.gif)

## Collectibles

![Inspecting earned objects, opening an achievement and filtering the gallery](reveal.gif)

Both themes were checked at 320, 390, 768 and 1366 CSS pixels. During a short 65-frame local sample including a chart selection or award opening at 390 and 1366 pixels, the 95th percentile frame interval was about 17 ms. This measures headless Chromium on the development machine. Physical-device testing remains open.
