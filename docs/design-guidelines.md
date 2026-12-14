# Knowit design guidelines

Source: [Knowit_Design_Guidelines.pdf](Knowit_Design_Guidelines.pdf), working reference v1, all four pages. Additional mandatory requirements below come from page 3 of [Knowit_Development_Plan.pdf](Knowit_Development_Plan.pdf). This is a living reference: extend it when additional design tips are supplied. Numbering identifies documentation rules, not interface sections.

## Study desk materials (Phase 6.2)

### Authenticated workspace

Keep the public cover and guest journal independent of the signed-in desk. Use real folders, cloth covers and completed or resumable sessions as navigation. Keep the home landscape compact, the library shelf open and the administration area dense enough to scan. Limit the moving sky to the page margins on browsing screens and to the landscape on dashboards. Leave a clear resting area for the sidebar cat above appearance, help and account controls.

- **Creation.** Show the draft title on a physical notebook. Choosing a subject changes its binding. The folder determines the cover color. Never suggest there is a saved custom cover setting. Keep title and folder immediately available and tuck description, tags and favorite status under optional details. Keep tutorials inside the dialog and retain unsaved-work protection.
- **Editing.** Keep the section index, question collection and writing surface together. Compact the collection into a horizontal strip on phones. Use illustrations to select the format of a new entry. Preserve the current question when the new-entry format changes. Keep front and back labels, answer choices, correct-answer controls, matching rows, notes and validation legible without relying on color. Give every reordering action a keyboard-operable button. Show the real save state and preserve recovery actions.
- **Setup.** Arrange the notebook shelf, mode demonstrations and question selection in reading order. Show availability, exclusions and the selected count beside the controls that change them. Keyboard focus should demonstrate each available mode just as hover does. Show active filters even when the panel is closed.
- **Practice.** Keep active work still between actions. Make card turns, pair connections and answer feedback consequences of a learner action. Pair lines indicate selections only. Allow repeated definitions and corrections before submission. Exam navigation shows recorded and unrecorded positions without giving away results. Keep hints and companion poses out of the exam. Do not animate continuously in a writing or study surface.
- **Completion.** Use recorded responses in session order. The dial excludes skips and self-ratings. Exam scoring includes skips. Give counts, comparisons and retry controls priority over celebration. Show a static result with identical information when motion is reduced.

Keep focus visible during transitions, preserve a usable layout at 320 CSS pixels, and leave room to scroll past notifications. Stop decorative motion in hidden tabs and respect both motion preferences. Use the [local comparison gallery](workspace-review/index.html) to check desktop and phone pairs, tablet layouts and interaction recordings.

The workspace is a study desk. Put subject color and depth into the learner's materials and keep navigation and form controls quieter. Review a screen in this order: spacing, color, icons, copy, typography, layout, component details, visuals and motion. This process adapts **Unslop** by Damir Sokolovsky, licensed under CC BY 4.0. Knowit's original artwork, starfield and motion preferences remain part of its identity. [Unslop](https://heydamir.design/unslop) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

- Use expressive illustration and motion where they make a study action recognizable. Knowit's brief takes precedence over the Unslop defaults for minimalism and decoration. Keep the approved two-cat logo and twelve original poses. Move whole illustrations and leave space for their full motion.
- Cut the folder tab into a darker back, layer ruled sheets behind the pocket and hinge the front on hover or keyboard focus. Keep the name and count readable while the sheets lift. Mark selection with a persistent outline. Carry subject ink from folder to notebook across visits and themes.
- Use printed landscapes, cloth grain, a shaded spine, stacked page edges and a serif title on notebook covers. The ribbon toggles the saved favorite. Separate it, Study, Edit and management controls from the cover link. Opening the cover turns a page in browsers with view transitions. Navigation works without the effect. Grid view keeps a single notebook at shelf size. List view keeps the same information in a compact row.
- Put library search and the grid/list switch within reach. Keep visibility and sort controls together under Filters. Use visible labels, native controls and an explicit selected state.
- Let study previews demonstrate flipping, connecting pairs, selecting an answer, revealing a response, marking an exam or fanning out mixed formats. Hover and keyboard focus play the demonstration once. Preserve the radio, label and availability reason. Reuse the still drawings in practice and history.
- Show actual inventory in the dashboard heading and keep motion inside the landscape. Recent sessions pair a method, title, date and duration with a graded accuracy ring when available. Use only automatically graded answers as the accuracy denominator. Separate skips and self-assessments. Keep exam scores inclusive of skips. Give each missed prompt a disclosure with the submitted and expected answers.
- Reserve the celebrating cat for at least 80% correct across the whole session and a passing score in exams. Use a thinking or reading companion for other outcomes. Keep count-up values within the actual range and expose final values to assistive technology immediately.
- Give sections distinct page tabs. Pair illustrated shortcuts with the complete question-format menu. Use punched paper for editing and a separate surface for notes. Keep a live question proof on wider screens and the Preview tab at every width. Pair save-state colors with text. Keep administration tabular and reserve motion for short feedback.
- For visual approval, compare identical saved fixtures, selections, themes and viewport sizes. Record the actual browser interactions separately so hover effects, ambient drift and completion feedback can be reviewed in motion.

## Journal design (Phase 4.2)

- The public cover uses twilight hills, an etched foreground and an orbital disc. Move whole layers slowly behind the copy. Reserve headline-scale type for the cover. On phones keep the disc below the headline and leave room for the pause control.
- Account pages share an atlas cover with orbital lines, a compact heading attached to its form, and one aligned control column. Use a full-width Google button with the approved mark. Put the visibility control inside the password input and keep validation text below it.
- The workspace uses open pages, an indexed sidebar, paper symbols and links to the next available action. Keep the focused study page still. Administration uses denser metric bands, bounded scrolling tables and chart data alternatives. Keep database values readable throughout counter animations.
- Light paper is `#F7F6FC` with aubergine ink and lavender controls. Dark paper is `#171622` with pale ink, muted plum terrain and lighter lavender controls. Mint distinguishes the Earth science example. Limit gradients and layered shadows to surfaces with a clear purpose.
- Use shared line icons alongside text. Decorative marks and scenes stay outside the accessibility tree. Forms, menus and dialogs retain native keyboard behavior. Tabs support arrow, Home and End keys. Reserve at least 44px for icon controls.
- Compose scenery from transformable HTML layers with SVG artwork inside. Pause it on hidden tabs and allow an explicit pause at the scene. Respect both motion preferences, including on counters, pressing controls and revealing answers. Keep full content and final values available when motion is reduced.
- Use tiny, low-contrast lavender stars behind the public and account covers and within dashboard headings. Let two layers drift at different speeds and keep the twinkle faint. Use the still pattern on touch and low-memory devices and under either reduced-motion setting. Keep the focused study background clear.
- Use local pointer coordinates for parallax on wide fine-pointer devices. Keep control hit areas stable as the artwork moves. Give primary buttons a lift, links an underline change, forms a focus halo and administrative rows a surface highlight. The dashboard contour print and ledger grid can drift within their heading, with independent access to the shared motion preference. Avoid ambient effects in focused study.
- The original pair remains Knowit’s logo. The 12 supplied tabby and tuxedo variations in `web/public/mascots/` are approved for the interface. Preserve the SVG and PNG sources and use responsive WebP copies in `Mascot`. Keep shapes, proportions, and expressions intact and limit motion to the whole image.
- Give cats a place on an existing edge or surface. Keep desktop welcome banners about 160–220 px tall with one 80–160 px companion, placed outside content flow. Use 40–80 px cats on sidebar shelves with enough clearance for navigation and account controls. Reserve larger art for landing and account covers. Keep cards, tables, and forms usable first. Decorative cats have no hit area and stay outside the accessibility tree. Pause motion on hidden tabs and keep focused study clear.
- Give the two-cat logo its own space. Assign each decorative cat to a distinct surface and leave clearance for its full tilt, hop and pointer travel. Check the whole silhouette against panel edges and nearby controls. When space narrows, change the perch alignment or omit an occasional visitor. A stack of notifications shares one mascot.
- The earlier phase examples below document how the foundation developed. These standards govern current screen composition, typography, permitted atmosphere, and transitions. The restrictions on fabricated content continue to apply.

## Tutorial guides and spotlights

- Teach one action per step. Name the control using its visible label and give a short instruction, such as “Choose **Add question**.” Show the next instruction when the action succeeds. Keep validation messages visible so the learner can correct an error in place.
- Highlight one target with a clear outline and a light surrounding scrim. Keep the target operable and its focus ring visible. Anchor the contextual tooltip beside the target on wide screens. On phones or at high zoom, move the instruction into the page flow when a floating panel would cover the target, keyboard, or navigation.
- Make instructions available to keyboard, touch and screen-reader users. Associate the instruction with its target, announce step changes concisely, and offer visible skip and resume controls. Keep focus in a predictable order and return it to the relevant control when the guide closes. Verify contrast in both themes and test at phone, tablet and desktop widths.
- Use one of the 12 approved cat poses as the guide. Reserve space beside the instruction for a brief whole-image greeting or reaction using the existing motion tokens. Keep the logo, target and controls clear throughout the movement. Use a still pose in focused study and under either reduced-motion setting, and pause decoration in hidden tabs. The text must communicate the complete instruction on its own.

## Visual patterns to avoid

The earlier design reference contains 20 restrictions:

1. Buttons: avoid arrows on every button.
2. Separators: avoid little decorative dots between words.
3. Eyebrows: do not overuse small labels above headings.
4. Backgrounds: avoid cream backgrounds.
5. Headlines: avoid inserting a single italic word for decoration.
6. Icons: avoid decorative sparkle icons.
7. Containers: do not put everything inside a card.
8. Copy: avoid overusing the word "quiet".
9. Sections: avoid numbering interface sections without a functional reason.
10. Status: avoid pulsing green dots.
11. Hero: avoid blurry glows behind the hero.
12. Typography: avoid Instrument Serif.
13. Borders: avoid decorative colored left borders.
14. Layout: avoid repetitive rows of three icon cards.
15. Headlines: avoid decorative pills above headlines.
16. Copy: avoid overusing the word "real".
17. Data: never display fabricated statistics as actual user data.
18. Copy: avoid artificial two-word marketing sentences.
19. Motion: avoid sections fading in on scroll.
20. Texture: avoid dithering as decoration.

## Practical visual rules

The new design reference contains 20 tips:

1. Left-align long text.
2. Text fills half the button; this is a visual proportion guideline.
3. Keep body text regular weight.
4. Tint your grays.
5. Keep Delete far from Save.
6. Use a tight heading line height.
7. Layer your shadows when shadows are needed.
8. Use sentence case.
9. Tint text on colored surfaces.
10. Align on the baseline.
11. Use labels, not placeholders, as field identifiers.
12. Use one hue per color.
13. Use more padding on the sides.
14. Say what buttons do.
15. Use more space above headings.
16. Mute colors in dark mode.
17. Right-align numbers.
18. Use the small text's height as a guide for gaps.
19. Add a CTA to empty states.
20. Use bigger landing page CTAs.

## Interaction and implementation

The new written reference contains 10 tips:

1. Disable submit buttons while their requests run and change their labels, for example to "Saving...". Prevent duplicate submissions.
2. Give small icon buttons a 44px hit area. A positioned pseudo-element with `inset: -10px` can expand a 24px target; check that targets do not overlap.
3. Set dark-mode theme using a blocking script in `<head>` before rendering, preventing a flash of the wrong theme on refresh.
4. Set `aspect-ratio` or explicit width and height on every image to prevent layout shifts during loading.
5. Wrap inputs in a `<form>` with `onSubmit` so pressing Enter submits the form.
6. Set `scroll-margin-top` on anchor targets to account for sticky header height.
7. Validate on blur or submit rather than on every keystroke. Re-check while typing only after the field has shown an error.
8. When a request fails, explain what happened and provide a retry button. Avoid endless spinners and blank screens.
9. Pause toast dismissal timers on hover and while the browser tab is hidden.
10. Add a 1200 x 630 Open Graph image so shared links display a preview.

## Knowit-specific standards

The planning reference adds eight standards:

1. Layout: use structured, open, content-focused layouts. Avoid excessive whitespace, repeated bento grids, unnecessary nested cards, and excessive rounding.
2. Typography: use clean, compact sans-serif type, consistent hierarchy, and natural, concise copy. Avoid oversized typography and generic AI marketing language.
3. Color and surfaces: use restrained colors, neutral surfaces, subtle borders, and consistent spacing. Avoid unnecessary gradients, glassmorphism, and excessive shadows.
4. Icons and decoration: use functional icons only. Avoid unnecessary emojis, badges, pills, and decoration without purpose.
5. Motion: use purposeful interactions such as card flips, matching feedback, and transitions. Avoid motion that interferes with usability.
6. Dashboard: prioritize actual learning progress and meaningful next actions. Show genuine database-driven statistics.
7. Navigation: keep navigation simple and predictable across the website and mobile app.
8. Learning experience: make studying enjoyable through functionality, not decoration. No mandatory streaks, penalties for breaks, or locked learning features.

## Development-plan requirements

The interface must be compact, content-focused, responsive, and recognizably designed for studying. Use clean sans-serif typography, neutral surfaces, limited color accents, subtle borders, clear hierarchy, and consistent light and dark themes.

The proposed brand palette is a planning baseline, not a requirement that every color appear on each page:

| Role | Color |
| --- | --- |
| Primary purple | `#6C5CE7` |
| Success green | `#22C55E` |
| Accent amber | `#F59E0B` |
| Light surface | `#F5F6FA` |
| Dark surface | `#171923` |

Use accessible contrast, visible focus indicators, keyboard navigation, and reduced-motion options. The mandatory restrictions above override earlier illustrative dashboard and card-heavy mockups. Avoid numbered UI sections, repetitive bento grids, everything-in-a-card layouts, decorative icons and badges, excessive spacing, oversized type, shadows, and rounding. Data and feedback must be genuine and purposeful.

## Visual direction for current and future interfaces

- Use soft lavender to distinguish selected navigation, active controls, and supporting surfaces. A subtle lavender-to-neutral gradient may define a small section or header when it clarifies hierarchy. In dark mode, use muted tones and check contrast across the full gradient.
- Keep layouts compact and organized. Use consistent corner radii on controls and panels, and reserve layered depth for menus, dialogs, and sections that need separation. Keep dense tables, forms, and reading areas on stable surfaces.
- Preserve the same hierarchy and actions on desktop and mobile. On smaller screens, use compact menus and let tables scroll within their own regions when necessary.
- Use the existing motion tokens for menu transitions, confirmation feedback, and control interactions. Respect both system and application reduced-motion settings.
- Use only the original two-cat SVG and PNG. Mockup statistics and unfinished features are illustrative. Show measured values with clear labels and time ranges. Where monitoring data is unavailable, say so.

In administration, use an active sidebar highlight and a single subtle lavender gradient on the overview header. Use open sections for totals and settings, and reserve compact bordered surfaces for charts and tables. Pair each chart with labeled, keyboard-accessible data. Keep account actions inside the account detail page and confirm changes before applying them.

## Phase 1 application (historical)

The temporary home uses a light neutral surface, compact system sans-serif typography, restrained purple, left-aligned content, a subtle separator, and no motion or invented statistics. The fallback route offers a keyboard-accessible Return home action. The home is an initialization notice, not a library empty state; no unavailable creation/study action is presented.

Dark mode, forms, request feedback, toasts, study animations, dashboard data, and the share-preview image remain requirements for their applicable future phases. No images or sticky headers are introduced during initialization.

## Phase 2 application (historical)

All source rules above remain in force. The implemented foundation uses semantic CSS variables exposed through Tailwind, system sans-serif typography, a 4px spacing base, 4/6/8px radius tokens, open sections, subtle separators, and shadows reserved for dialogs, menus, tooltips, and toasts. Standard controls have a minimum 44px target; landing CTAs use 48px. Headings range from 20px section titles to a maximum 40px landing heading.

The proposed primary purple is adjusted to `#5946CF` for accessible light-mode text and buttons. Dark mode uses muted `#B6A9FA` with dark button text. Semantic text and action color pairs were checked at 4.5:1 or higher; active form boundaries meet 3:1 on their surfaces. Disabled controls remain visually distinct. Focus uses a visible 3px outline. State is communicated with text as well as color.

Light/dark/device themes are applied by a blocking `public/theme.js` script before React and styles load. The React provider maintains device changes and local preference updates; unavailable storage falls back safely. Reduced-motion settings disable meaningful animation and transition durations. No scroll entrance effects are used.

The public layout supports the landing and account shells. The application layout uses a desktop sidebar and a modal mobile menu, with all destinations available in both. Study activity has a separate focused layout without the sidebar. Route changes update the document title and focus main content; skip links and active-route indicators support keyboard navigation.

The landing's single astronomy question is explicitly an illustrative example, not saved user data or a study engine. Planned features are described as planned. Data-dependent pages use honest empty states with working navigation actions. Account and reviewer forms are disabled with visible availability explanations; no details are submitted. Only theme preferences persist locally.

The 1200 x 630 Open Graph PNG is included. Before eventual public deployment, set its metadata to an absolute URL on the final host and verify the social preview. Database statistics, authentication, study animations, and actual form submission/validation flows remain for later phases; reusable controls and states are prepared now.

## Phase 2.1 brand and visual direction

Phase 2.1 introduced the two-cat illustration as Knowit’s official logo. Preserve the original SVG and PNG at `web/public/brand/`, including colors, proportions, and transparency. Use the existing art with `BrandLogo`, the favicon, and the sharing composition. Reserve its dimensions and use it selectively in the header, sidebar, and landing example. The current Phase 4.2 guidelines above cover the supplied individual variations. The landing motion transforms the whole asset.

Minimalism gives the content room to read and the actions room to stand out. Use neutral surfaces, compact headings, thin borders, and depth where it supports hierarchy. Raised primary buttons distinguish the next action. The landing example and account form preview warrant raised surfaces. Long explanatory sections, navigation, and empty states can use open layouts and separators. A small amount of warm color can clarify notices. Avoid repeating the same treatment for every block.

| Role | Light | Dark |
| --- | --- | --- |
| Page surface | `#F8F9FC` | `#171923` |
| Text | `#302525` | `#ECECF4` |
| Purple for accessible actions and text | `#5946CF` | `#B6A9FA` |
| Soft purple surface | `#EEEBFC` | `#302A48` |
| Warm notice surface and text | `#F7EEE6` / `#69452F` | `#302622` / `#EDC6A5` |

`#6C5CE7` is the brand purple reference. The interaction tokens use theme-specific shades for contrast. Warm, coral, and amber in the art retain their original colors. Keep semantic success and error distinct, and communicate state with text as well as color.

## Phase 2.1 motion standards

| Interaction | Default |
| --- | --- |
| Button press | 120 ms |
| Hover, checkbox, navigation, dropdown, and toast exit | 170 ms |
| Tooltip | 120 ms, with 65 ms entrance delay |
| Dialog, mobile menu, and toast entrance | 220 ms |
| Selected route entrances and answer reveal | 230 ms |
| Future flashcard flip and stack | 400 ms |
| Future answer feedback, swipe, matching, and achievement | 340 ms |
| Future progress fill | 480 ms |
| Future session completion and optional confetti | 1,000 ms |
| Landing logo settle | 4,200 ms, once per landing mount |

Use gentle easing and small distances. Keep space for both states of a changing element. Transform and opacity handle movement. Color and shadow changes are limited to small interactive surfaces. Skip application-wide transitions between frequent destinations. Overlays close their interactive state immediately and may finish the visual exit separately where the browser supports discrete transitions.

Respect `prefers-reduced-motion` and the local Settings control. Stop the mascot’s decorative motion when the tab is hidden and keep decorative effects out of focused study. No animation is required to understand feedback or complete an action. No autoplay sound or scroll-triggered entrances. Keep interactive targets touch-friendly, preserve keyboard focus, and keep layout dimensions stable.

Future learning hooks live in `web/src/styles/motion.css`. The caller supplies genuine study state, manages accessible names and visibility on card faces, and exposes actual progress semantics. Confetti is optional, finite, decorative, and hidden in focus and reduced-motion modes. Use it only after a genuine completion. The landing recall example remains an illustration and records no activity.
