# Foundational UI

Use semantic tokens from `src/index.css`; avoid hard-coded page colors and competing component styles. Native controls and browser dialogs supply the underlying semantics. No UI framework is installed.

| Component | Contract |
| --- | --- |
| `Button` | Defaults to `type="button"`; use `type="submit"` inside forms. Supports primary/secondary/ghost/danger, normal/large, disabled, `loading`, and `loadingLabel`. Loading disables duplicate activation and exposes `aria-busy`. |
| `LinkButton` | Styled React Router link for navigation. Use a button for actions and a link for destinations; no fake disabled links. |
| `Input`, `Textarea`, `Select` | Required visible `label`, optional `hint`/`error`, native props and refs. Generate stable IDs and associate descriptions/errors. Caller owns validation and values. |
| `Checkbox` | Native input with a clickable label area, hint/error associations, and controlled or uncontrolled props. |
| `Dialog` | Controlled `open`, `onClose`, `title`, optional `description`, and children. Uses `showModal()`, native inert background, explicit Tab wrapping, Escape/backdrop dismissal, scroll locking, and trigger-focus restoration. One modal at a time. |
| `Dropdown` | Action menu with `label`, optional disabled state and top/bottom placement, and `items` containing `label`, `onSelect`, optional `disabled`. Supports arrows, Home/End, initial-letter search, Enter/Space, Escape, outside click, and Tab exit. Use `Select` for form choices. |
| `Tooltip` | Supplemental `content` for one focusable child. Opens on focus/hover, stays hoverable, avoids viewport edges, and dismisses on Escape. Do not put essential help or interactive content in a tooltip. Native disabled controls cannot receive focus. |
| `Toast` / `ToastProvider` | Use `useToast()(message, options)`. Normal duration defaults to 6000ms; `duration: 0` and `tone: 'error'` remain until dismissed. Timers pause on hover, focus, or hidden document; at most three notices display while others queue. Live status/alert messages and a named dismiss action are included. |
| `LoadingState` | Text status plus a motion-aware indicator. Caller must replace it with content or an actionable error when the operation resolves. |
| `EmptyState` | Requires title, description, and a meaningful action. Do not fabricate user data to fill the space. |
| `ErrorState` | Alert text and required retry callback; supports `retrying` with a disabled/loading retry action. |

Wrap inputs in a form with `onSubmit`. Validate on blur or submission; only re-check on change once an error is visible. Keep destructive actions away from Save. Future data operations must handle loading, failure, and retry; no backend requests are implemented by this layer.

The public/application/focused layouts each provide a main landmark and skip link. `RouteEffects` updates page titles and moves focus on route changes. Application routes will need real authentication and authorization in a later phase; layout membership is not access control.

Theme initialization in `public/theme.js` must stay ahead of styles and the app module. `ThemeProvider` handles runtime updates and device/storage events. Keep both paths consistent when changing theme storage or theme values.

The development fixture at `/tests/fixtures/ui.html` exercises controls without adding a component gallery to product navigation. Run the browser suite after a build; see the root README for prerequisites and limitations.

Implementation references: [native dialog](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog), [WAI menu-button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/), and [Tailwind theme variables](https://tailwindcss.com/docs/theme).
