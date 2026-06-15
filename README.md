# The Defense Meter

A self-contained, static website that visualizes U.S. defense spending as a **live per-second burn-rate counter** — what the money buys, and where it lands. Built to be screenshot- and share-friendly.

It is **100% static**: HTML, CSS, and vanilla JavaScript. No build step, no backend, no API keys, no runtime network calls. Drop it on any static host and it works. That also means it won't break under a traffic spike.

---

## Run it locally

Just open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Host it (pick one)

- **GitHub Pages** — push these files to a repo, then Settings → Pages → deploy from branch (root). Done.
- **Netlify / Vercel / Cloudflare Pages** — drag-and-drop the folder, or point it at the repo. No build command; publish directory is the project root.
- **Any web server / S3 / object storage** — upload the files as-is and serve `index.html`.

For nice link previews on X/Twitter, the page already references `assets/og-image.png`. Once it's live, paste your URL into the [X Card Validator](https://cards-dev.twitter.com/validator) to prime the cache. If you change the domain, no code change is needed — the image path is relative.

---

## File layout

```
index.html            # structure + meta/share tags
assets/styles.css      # all styling
assets/data.js         # ← every number lives here (edit this to update)
assets/app.js          # counters, receipt, map, interactions
assets/og-image.png    # 1200×630 social share card
```

## Updating the numbers

Open `assets/data.js`. Everything is labeled and commented:

- **`VIEWS`** — the two toplines (DoD appropriation and total national defense). Change `annual` for a new fiscal year.
- **`CATEGORIES`** — the budget-by-title breakdown (these sum to the DoD topline).
- **`ITEMS`** — hardware and their approximate unit costs (drives "what it buys" + the receipt).
- **`STATES`** — per-state defense spending for the map (`spend` in $ billions; `null` = outside the published top 10).
- **`CONTRACTORS`** and **`SOURCES`** — the Beltway panel and the citations list.

To regenerate the share card after changing the headline number, edit the value in the image script and re-run it (Pillow required).

### Optional: wire up live data

For periodically refreshed figures, [USASpending.gov](https://api.usaspending.gov/) exposes federal award data via a public API. It is **not** real-time (awards post on a lag), so the honest pattern is a scheduled job that recomputes the figures and rewrites `data.js` — not a fetch on page load. The site is intentionally built so it never depends on a live call.

---

## Methodology (the short version)

This is a **burn-rate** visualization — the same idea as a national debt clock. There is no public real-time feed of money leaving the Treasury, and none of munitions used. So every counter takes a **real, enacted annual figure** and spreads it evenly across the 31,536,000 seconds in a year. The "what it buys" cadences divide that per-second rate by an item's approximate public unit cost, and the receipt lists those as **alternatives, never a sum** (each assumes the whole rate). These are honest estimates of scale, not measurements of specific events. The toplines and per-state totals are official; the budget-title split and unit costs are rounded public figures.

## Sources

- FY2026 enacted DoD appropriation ($838.7B) — Senate/House Appropriations Committee
- National-defense topline over $1T — House Appropriations Committee
- Defense Spending by State, FY2024 — DoD Office of Local Defense Community Cooperation (OLDCC)
- FY2026 weapon-system funding — Congressional Research Service
- Live federal award data — USASpending.gov

Full links are listed in the page's "Methodology & sources" section.

---

## Notes

- Not affiliated with, or endorsed by, any government agency or contractor.
- Counters reset on each page load (that's the point of "spent since you opened this page").
- Accessibility: responsive to mobile, visible keyboard focus, and `prefers-reduced-motion` respected.
- No analytics, cookies, or trackers.
