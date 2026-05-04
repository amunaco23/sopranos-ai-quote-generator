# sopranos-ai-quote-generator — Releases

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
