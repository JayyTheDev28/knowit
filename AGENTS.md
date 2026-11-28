# Knowit contributor instructions

Read `docs/plan.md`, `docs/design-guidelines.md`, and `docs/progress.md` before changing scope or appearance. Preserve existing routes, accessibility, and completed functionality.

- Use the original two-cat illustration in `web/public/brand/knowit-logo.svg` and `web/public/brand/knowit-logo.png` as Knowit’s only mascot and logo. Preserve the files, colors, proportions, and transparency. Use `BrandLogo` for the wordmark lockup. Avoid additional mascots, poses, expressions, paw prints, and independently animated facial features or limbs.
- Use compact system sans-serif type, open layouts, and a restrained purple palette. Use layered surfaces, borders, small radii, and shadows where they clarify hierarchy or reinforce an action. Keep warm color to supporting surfaces. Use the theme tokens and verify both themes before adding colors.
- Use native CSS and React state for motion. Start from the timing tokens in `web/src/styles/motion.css`. Use short presses, subtle hover and focus feedback, and brief overlay and route transitions. Reserve slower motion for the landing mascot and optional study completion feedback.
- Animate transform and opacity where practical. Reserve image dimensions, keep content available during transitions, retain keyboard focus, and use text for important states. Follow the device’s reduced-motion preference and Knowit’s local reduction setting. Pause decorative motion when the tab is hidden. Leave it out of focused study.
- Use honest examples and empty states until data exists. Phase 2.1 ends before authentication, database work, backend integration, and new study features. Verify changes with lint, TypeScript, the production build, and the browser suite.
