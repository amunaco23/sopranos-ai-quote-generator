# sopranos-ai-quote-generator — Releases

## November 13, 2026 — Dev preview auto-port
**Shipped:** 4:00 PM CT

### What shipped
- No user-facing changes

### Stack
- Modified: `.claude/launch.json` — `autoPort: true` so the dev preview picks a free port when 3000 is taken

---

## November 13, 2026 — Smarter quote matching
**Shipped:** 3:55 PM CT

### What shipped
- Typed situations now return a fitting quote ~76–78% of the time on a 45-case test set, up from ~11%
- Fixed: the AI picker was calling a retired Groq model, so every request silently fell back to the top keyword hit
- Search understands everyday phrasing ("hungover", "got dumped", "stole my lunch") via per-quote "use when" notes and AI query expansion
- Falls back to a smaller model, then to the top search hit, when Groq rate-limits

### Stack
- New: `lib/textSearch.ts` — BM25 search with field weights and a light stemmer (replaces substring scoring)
- New: `data/quote-notes.json` — "use when" + keywords for all 464 quotes, keyed by quote text
- Modified: `lib/candidateSelector.ts` — blended raw + expanded search, character aliases, top 20 candidates
- Modified: `lib/groq.ts` — `gpt-oss-20b` query expansion, `gpt-oss-120b` pick with `gpt-oss-20b` fallback, JSON mode, pick by number
- New: `scripts/generate-notes.ts` (`npm run generate-notes`) — writes notes for new quotes; added to the CSV workflow (needs `GROQ_API_KEY` repo secret)
- New: `scripts/eval-matching.ts` + `scripts/eval/cases.json` (`npm run eval:matching [-- --e2e]`)

---

## May 5, 2026 — ESC key navigation
**Shipped:** 1:00 AM CT

### What shipped
- ESC from View All grid → closes overlay, returns to main page
- ESC from character spotlight → returns to View All grid
- ESC from main page with search results → clears everything, resets to initial state

### Stack
- Modified: `components/SpotlightCharacterMode.tsx` — `keydown` listener on `window`, scoped to current view
- Modified: `app/page.tsx` — `keydown` listener clears results state when browse overlay is closed

---

## May 5, 2026 — Sticky header in spotlight, hover zoom on View All grid
**Shipped:** 12:30 AM CT

### What shipped
- Spotlight view: sticky header animates in from top when hero row scrolls out of view — contains back button, character avatar (32px), and character name with backdrop blur
- View All grid: hovering a character avatar now scales it to 107% with a spring bounce, deeper shadow, and BorderBeam — makes the grid feel alive
- Sticky header uses IntersectionObserver on the hero row (threshold 0.1) and renders outside the scroll container so it doesn't affect layout

### Stack
- Modified: `components/SpotlightCharacterMode.tsx` — extracted `SpotlightView` sub-component with IntersectionObserver + sticky header as absolute sibling; hover scale added to `CharacterGridCell`

---

## May 5, 2026 — Fix AJ and Hesh missing avatars, display name overrides
**Shipped:** 12:00 AM CT

### What shipped
- Fixed AJ Soprano and Hesh Rabkin showing initials instead of photos in View All grid — image map keys now match exact DB character names
- AJ displays as "AJ" (was "Anthony"), Hesh displays as "Hesh" (was "Herman")

### Stack
- Modified: `lib/characterData.ts` — corrected keys to `"Anthony 'A.J.' Soprano Jr."` and `"Herman 'Hesh' Rabkin"`
- Modified: `components/SpotlightCharacterMode.tsx` — added AJ and Hesh display name overrides

---

## May 4, 2026 — UI polish: push state, hint copy, surprise icon, TAP label
**Shipped:** 3:00 PM CT

### What shipped
- View All grid: avatar circles now have a tactile push/spring animation on tap (scale 88%, shadow drop, spring release)
- "TAP A CHARACTER" label at top of grid — uppercase, letter-spaced, brighter
- Surprise Me button ✦ icon doubled in size (16px) without changing button height
- Hint tooltip copy changed to "What's the mood? We got the quote."
- "Got it" replaced with an × icon to dismiss the hint

### Stack
- Modified: `components/SpotlightCharacterMode.tsx` — push state on BorderBeam, new TAP A CHARACTER label style
- Modified: `components/QuoteInput.tsx` — icon size, hint copy, X dismiss button

---

## May 4, 2026 — Font: Fira Mono site-wide, bold character names
**Shipped:** 2:00 PM CT

### What shipped
- Updated site-wide font to Fira Mono (Google Font, self-hosted via next/font)
- Character names in View All grid labels are now bold
- Character name in spotlight hero (per-character quote view) is now bold

### Stack
- Modified: `app/layout.tsx` — Fira Mono via `next/font/google`, weights 400/500/700
- Modified: `components/SpotlightCharacterMode.tsx` — `font-bold` on grid labels and hero name

---

## May 4, 2026 — AFM-178/176/177/179: Quote matching fix, View All animation, back button
**Shipped:** 1:10 PM CT

### What shipped
- Fixed HTTP 413 error — search now works again; Groq only receives 30–60 scored candidates instead of the full 462-quote database
- Local candidate scoring uses keyword matching, tag scoring, theme inference, character alias detection, and episode references
- Graceful fallback: if Groq fails, returns the top locally scored quote instead of crashing
- View All grid now animates avatars in row-by-row from top to bottom on load
- Fixed back button bug from character spotlight → grid (race condition on animation end + child event bubbling)
- Updated quote database regenerated from new CSV (462 quotes)

### Stack
- New: `lib/candidateSelector.ts` — standalone scoring/pre-filtering module
- Updated: `lib/groq.ts` — new single-quote response format with local fallback
- Updated: `app/api/quote/route.ts` — simplified to use new matchQuotes return type
- Updated: `app/globals.css` — new `gridCellIn` keyframe
- Updated: `components/SpotlightCharacterMode.tsx` — staggered animation delays + back button fix
- Updated: `data/quotes.csv` + `data/quotes.json`

## May 4, 2026 — UI polish: border beam, avatar sizes, quote tags, mobile grid
**Shipped:** 11:00 PM CT

### What shipped
- Border beam on View All grid hover (mono, 1.5s) + push/press state on character tap
- Reverted filter row to original red ring — border beam stays on input card + View All only
- Avatar sizes +15% across all spots: filter row 36→42px, grid 80→92px, hero 72→83px, quote cards 44→51px
- Quote attribution replaced with styled pill tags: character name + episode (e.g. "S6 E14") + episode title
- Episode format now reads "S2 E5" with a space instead of "S2E5"
- View All grid: 3 tight columns on mobile (was 2 due to auto-fill), desktop unchanged
- Input card border beam: duration and strength tuned (8s, 0.86)

### Stack
- Modified: `components/SpotlightCharacterMode.tsx` — push state, hover beam settings, avatar sizes, mobile grid class
- Modified: `components/CharacterAvatars.tsx` — avatar size 36→42px
- Modified: `components/QuoteCard.tsx` — attribution → pill tags, avatar size 44→51px, S2 E5 format
- Modified: `components/QuoteInput.tsx` — beam duration/strength tuned
- Modified: `app/globals.css` — `.character-grid` responsive class (3-col mobile, auto-fill desktop)

---

## May 4, 2026 — Border beam on input card
**Shipped:** 12:00 AM CT

### What shipped
- Added animated border beam effect to the text entry box — mono color variant, 5s duration, 0.97 strength

### Stack
- Modified: `components/QuoteInput.tsx` — wrapped input card with `<BorderBeam>` component
- Added: `border-beam@1.0.1` npm package

---

## May 3, 2026 — Quote DB: 487 quotes + Meadow Soprano added to filters
**Shipped:** 10:30 PM CT

### What shipped
- Added Meadow Soprano to character filter row and View All grid (was previously excluded pending image)
- Added 40 new quotes extracted from Reddit (IDs 448–487) — Paulie Gualtieri (14), Christopher Moltisanti (13), Uncle Junior (13)
  - Notable additions: Pine Barrens quotes, "Hasidim but I don't believe em", Christopher's intervention, "He was gay, Gary Cooper?", Junior's "cunt hair" quote, "The feds are so far up my ass I can taste Brylcreem", and more
- Total quote count: 447 → 487

### Stack
- Modified: `data/quotes.json` — 40 quotes added (IDs 448–487), 487 total
- Modified: `lib/characterData.ts` — added Meadow Soprano image mapping
- Modified: `app/page.tsx` — removed Meadow Soprano from EXCLUDED_FROM_FILTER
- Added: `public/Meadow.png`

---

## May 3, 2026 — Quote DB: 447 quotes + Carmine character split
**Shipped:** 10:00 PM CT

### What shipped
- Replaced quote database with updated CSV — 275 → 447 quotes, adding new characters: Richie Aprile, Big Pussy Bonpensiero, Feech La Manna, Johnny Sack, Phil Leotardo, Adriana La Cerva, Furio Giunta, Tony Blundetto, Artie Bucco, Hesh Rabkin, Meadow Soprano, AJ Soprano, Vito Spatafore, and more
- Split Carmine characters: Little Carmine Lupertazzi → `LittleCarmine.png`, Carmine Lupertazzi (Sr.) pre-wired with `CarmineLupertazzi.png` — ready for quotes

### Stack
- Replaced: `data/quotes.json` — 447 quotes (up from 275)
- Modified: `lib/characterData.ts` — updated Little Carmine image path, added Carmine Lupertazzi entry
- Added: `public/LittleCarmine.png`, `public/CarmineLupertazzi.png`
- Removed: `public/Carmine.png`

---

## May 2, 2026 — Quote DB: Rename Carmine + 17 new quotes
**Shipped:** 12:10 AM CT

### What shipped
- Renamed "Carmine Lupertazzi" → "Little Carmine Lupertazzi" across all 11 existing quotes
- Grid displays him as "Carmine" via display name override
- Added 17 new quotes (IDs 259–275) — Tony, Christopher, Paulie, Livia, Phil, Johnny Sack, Uncle Junior, Little Carmine
- Total quote count: 258 → 275

### Stack
- Modified: `data/quotes.json`
- Modified: `lib/characterData.ts` — updated CHARACTER_IMAGES key
- Modified: `components/SpotlightCharacterMode.tsx` — added Little Carmine display name override

---

## May 2, 2026 — AFM-166: Character Avatars in Quote Results
**Shipped:** 11:59 PM CT

### What shipped
- Character headshot (44px circle) now appears on the left of every quote card in main search results
- Avatars hidden in Spotlight/View All mode (already shown in hero row — no redundancy)
- Slightly tightened spacing between quote text and attribution line

### Stack
- Modified: `components/QuoteCard.tsx` — added avatar with `showAvatar` prop (default true), imports from `lib/characterData`
- Modified: `components/SpotlightCharacterMode.tsx` — passes `showAvatar={false}`

---

## May 2, 2026 — AFM-168: Spotlight Character Mode Polish
**Shipped:** 11:55 PM CT

### What shipped
- Fixed flash when tapping a character — overlay now stays mounted during grid→spotlight transition, no white flash
- Quote cards now animate in after the hero avatar, not before
- Hint text ("Tap a character to see their quotes") centered on same line as Back button
- Grid display name overrides: Uncle Junior → Junior, Ralph → Ralphie, Big Pussy → Pussy, Dr. Jennifer Melfi → Dr. Melfi
- Left-edge scroll fade in character filter row now starts 4px earlier to cover partially-visible avatars

### Stack
- Modified: `components/SpotlightCharacterMode.tsx` — grid/spotlight state moved fully internal; single fixed overlay; display name map
- Modified: `app/page.tsx` — simplified browseMode to `'default' | 'browse'`
- Modified: `components/CharacterAvatars.tsx` — left fade `left: -4px` fix

---

## May 2, 2026 — AFM-168: Spotlight Character Mode
**Shipped:** 11:30 PM CT

### What shipped
- New "View All" button next to "Surprise Me" opens a full-screen character browse mode
- Character grid: all 25 characters displayed as large 80px circular headshots with first name labels; red ring on hover
- Tap any character to enter Spotlight view: hero avatar (72px, red ring), full name, quote count, and all their quotes as stacked cards
- Staggered animations: grid fade-in, grid fade-out + scale on character tap, hero slide-in from left, quote cards stagger up 50ms apart
- Back from spotlight → grid (instant); Back from grid → default view (fade)
- All quote data filtered client-side from local quotes.json — no extra API calls

### Stack
- New: `components/SpotlightCharacterMode.tsx` — full character browse component (grid + spotlight sub-views)
- New: `lib/characterData.ts` — shared CHARACTER_IMAGES map and getInitials helper (extracted from CharacterAvatars)
- Modified: `components/QuoteInput.tsx` — added onViewAll prop + "View All" pill button
- Modified: `app/page.tsx` — browseMode/spotlightCharacter state + wiring
- Modified: `app/globals.css` — 4 new keyframes: gridFadeIn, gridFadeOut, heroSlideIn, quoteCardIn
- Modified: `components/CharacterAvatars.tsx` — imports from shared lib/characterData.ts
