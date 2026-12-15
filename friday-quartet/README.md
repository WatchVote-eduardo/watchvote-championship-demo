# The Friday Quartet

An isolated, browser-only WatchVote concept: four watches in a 2×2 editorial gallery on desktop and a single-column stack on mobile. It does not change or call WatchVote's voting system. No login, runtime dependencies, or build step.

## Run

From this folder: `python3 -m http.server 4310 --bind 0.0.0.0`, then open http://localhost:4310. From the repository root, the existing `npm start` also serves it at `/friday-quartet/`.

Tests from the repository root: `node --test friday-quartet/model.test.mjs`. JavaScript syntax: `node --check friday-quartet/app.mjs`.

Votes persist in localStorage under `watchvote-friday-quartet-v1`, with graceful in-memory fallback. Each device adds at most one vote per watch to the sample counts. Reset clears only this demo's votes. No network voting, personal data, analytics, authentication, service worker, or production integration is included. Results update immediately after submitting; they are not shared across visitors.

Images are bundled original WebP files fetched with read-only GETs from the four URLs in the supplied findings dated 15 December 2026. The same findings supply specifications and starting result counts (Rolex 26/18, Alexandre Martin 28/25, Roger Dubuis 34/35, Lange 57/18). Prices and model references are deliberately omitted because they were not displayed. Google Fonts loads Jost and Cormorant Garamond properly; unlike images, fonts require connectivity.

Reason-chip labels and editorial descriptions are demo copy: exact authenticated reason strings were not available in the findings. Experience options and submit/validation wording follow the request and available findings. Existing championship files are unchanged.
