# The Friday Lineup

Standalone WatchVote guided four-watch voting demo. Does not change the championship site or connect to WordPress. Python 3.10+ standard library only; no install or build step.

## WatchVote landing-page presentation

The full public WatchVote landing-page markup and styles were copied read-only at the owner's request. The original header/navigation, hero backdrop, collector benefits, press logos, How It Works, Previous Results, Editorial, New Voices, VLog, awards/newsletter, Instagram section, and footer surround the Friday Lineup. Only the hero ballot is replaced with the four-watch experience. `reference.css` retains the site's public styling; `styles.css` is scoped to `#friday-shell`; `landing.css` adapts the ballot to the reference hero. Forty public reference images/backgrounds are bundled under `assets/reference/` so the replica does not hotlink images.

WordPress scripts, trackers, login forms, hidden legacy ballots, and form-posting integrations are not copied. `landing.mjs` handles the local mobile menu and preview-only newsletter messages; newsletter entries are never sent or saved. Voting/navigation calls to action lead to the local Friday ballot. Editorial and information links open their original public pages in a new tab. Google Fonts explicitly loads Jost and Cormorant Garamond. The page makes no write requests to watchvote.com.

```sh
python3 server.py --port 8793
python3 -m unittest discover -s . -p 'test_*.py'
```

Open the server root. Google Fonts loads Jost and Cormorant Garamond. All four supplied WebP photographs are bundled in `assets/`.

## Data and behavior

The December 15, 2026 findings supply watch names, specs, photos and sample starting counts. No prices or displayed references are invented. Exact authenticated reason-chip wording was not observable in the supplied findings; the six neutral collector reasons are demo copy. Experience options and ballot validation follow the request and findings.

The community tally starts from the findings' sample counts and adds real **demo-only** submissions shared across visitors. Results refresh every ten seconds. One anonymous UUID is kept in browser localStorage; the server stores that visitor's choice, reasons and experience. Revisiting/editing replaces a vote, never doubles it. Reset removes only that browser's demo votes, not the sample counts or anyone else's votes. Nothing is submitted to watchvote.com. An unavailable API shows an error and never claims a successful vote.

SQLite state lives outside the checkout at `~/.local/share/watchvote-friday-lineup/votes.sqlite3`; override with `WATCHVOTE_DEMO_DB` or `--db`. This is an anonymous prototype, not an authenticated production election or abuse-resistant voting service. If browser storage is unavailable, votes last for the current page session only.

The four progress buttons support jumping at any time and stay visible while scrolling on mobile. Each submitted ballot reveals separate Yes/No bars, counts, integer percentages and the next unvoted watch. The fourth completed ballot shows its Current Results first, then a “View your Friday Summary” button; completion messaging is inline, never a floating toast. Summary cards offer revisiting/editing and technical specs. Opening specs survives ballot choices. Validation errors clear as their fields are corrected. At desktop widths all four are side by side; mobile stacks for legibility and offers 44px touch targets for reasons, experience and Edit. Native details and real form controls support keyboard interaction and reduced-motion settings.

## Image sources

- https://watchvote.com/wp-content/uploads/2026/12/Rolex-18038-lapis.webp
- https://watchvote.com/wp-content/uploads/2026/12/alexandre-martin_the-superb-1965-1.webp
- https://watchvote.com/wp-content/uploads/2026/11/roger-dubuis_hommage-la-placide-1.webp
- https://watchvote.com/wp-content/uploads/2026/11/a-lange-sohne_odysseus-1.webp

No service worker is registered, and the manifest does not promise offline behavior. Deploy with `python3 server.py --port 8793` from this directory. The existing repository-root championship app is untouched.
