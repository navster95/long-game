# Adding Books to a skin (builders only)

Books is one shared component: `src/Books.jsx` + `src/books.css` (all selectors under `.books`), logic in `src/books.js`, data from `useMission()` (`m.books`, `m.book.add/update/toggle/remove/reorder`). Reference skins: `voyage`, `garden`. Do not fork the component; re-theme it.

## Steps
1. `import Books from '../../Books.jsx'` in your skin.
2. Add a nav entry (tab or section) in your skin's own idiom and a view key, e.g. `books`.
3. Render `<Books m={m} labels={BOOK_LABELS} />` in that view. It renders its own `<h1>`, intro, add form, queue, filters and Finished list, so do not wrap it in another page header. Show `m.error` the way your other views do.
4. In your skin CSS, set the `--books-*` variables on your skin's root class (they inherit), referencing your own variables so light/dark follows automatically. Then add small overrides under `.your-skin .books ...` (e.g. `.bk-h1` font, `.bk-eyebrow`, `.bk-t` title font). Your selectors need specificity above `.books .bk-x` (0,2,0): start with `.your-skin .books`.
5. Look at it at 1280 and 375 wide, light and dark. Watch for your skin's global `input`, `button`, `h1`, `ul` rules leaking in (the component's input selectors are written at (0,3,1) to beat common skin resets; check yours).

## Variables (set on an ancestor; all have defaults)
`--books-ink` text, `--books-muted` secondary text, `--books-surface` card/row fill, `--books-line` borders, `--books-accent` accent (Up next badge, focus, drag slot), `--books-accent-ink` text on accent, `--books-danger`, `--books-font`, `--books-display-font` (heading, numbers), `--books-radius`, `--books-shadow` (lifted row).
Area dot colors `--books-c0..c5` and `--books-cg` (gray, 7th area onward) are validated for light and dark; override only if you re-validate with the dataviz `validate_palette.js` on your surface. Never use the learn/apply/side hex values. Label text is always ink; color appears only as the dot.

## Labels (all optional; plain defaults)
`eyebrow` (small caps line above the title, default none), `title`, `sub`, `add` (add-button text and form name), `queue` (queue heading), `next` (badge on #1), `finished` (collapsible list heading), `empty`, `emptyFilter`, `noneFinished`.

## Behavior you get for free
Pointer-event drag by handle (mouse and touch, auto-scroll, Escape cancels, lifted row, dashed drop slot), Alt+Up / Alt+Down on the focused handle, Move up/down buttons on hover and focus (always visible on touch), aria-live announcements, area filter with counts (dragging while filtered reorders among the visible books), inline edit (Escape cancels), delete with confirm, Finished list with `date()`. Reduced motion removes the row-shift transitions.

## Rules
Colors follow first appearance by book id (not queue order), so they stay stable when reordering. Do not edit `App.jsx`, `api.js` or `data.js`. `book.reorder(ids)` takes the full new order of unfinished books and updates optimistically (rolls back and sets `m.error` on failure).
