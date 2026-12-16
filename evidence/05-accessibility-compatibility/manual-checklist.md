# Accessibility and Compatibility Checklist

## Implemented in source

- A skip-to-content link on all six pages.
- Semantic page landmarks (`header`, `nav`, `main`, `footer`).
- Explicit labels for form controls.
- Visible keyboard focus styling using `:focus-visible`.
- An accessible navigation toggle with `aria-expanded` and `aria-controls`.
- Live regions for report results, notices, and toast feedback.
- `aria-invalid` and field-specific error messages on the report form.
- Alternative text on the brand image (decorative brand marks use empty alt text).
- Responsive CSS breakpoints and a `prefers-reduced-motion` override.

## Manual verification to perform on the local computer

- [ ] Browse each page using keyboard only (Tab, Shift+Tab, Enter, Space, Escape where applicable).
- [ ] Confirm focus remains visible on links, buttons, inputs, selects, and textareas.
- [ ] Submit the report form with missing and invalid values; confirm readable field errors.
- [ ] Test desktop (1440px), tablet (768px), and mobile (390px) layouts.
- [ ] Confirm the admin table scrolls horizontally on narrow screens without hiding actions.
- [ ] Check color contrast with a contrast analyzer.
- [ ] Test current Chrome/Edge and one additional browser.
- [ ] Test with a screen reader if available.

These manual checks are not reported as executed in this build environment.
