# CLAUDE.md: making this invite someone else's

This repo is a party invite. The person you're helping wants it to be **their** party. Your job: ask what you need, change every spot that still describes the original party, check it works, and leave the rest alone.

## When they say "make this mine" (or similar)

**1. Ask first, in one message.** Ask only for what you can't guess, and offer sensible defaults:

- Host's first name and the age they're turning (or "no age": see *Not a birthday?* below)
- Date, start time, time zone
- Venue name and address (for the Google Maps link)
- WhatsApp number with country code. Ask for it; never invent one.
- Where answers should go: their own Google Sheet with email alerts (default, free, works on GitHub Pages) or Vercel with the built-in host page. See README §3.
- Default look: classic (default) or spooky? Keep the toggle?
- Dress code (spooky mode shows one)
- Tone: keep the rude, roasting jokes (default), tone them down, or rewrite them in their voice
- Drinks: keep the 4 spirits and 8 mixers, or change them?

**2. Change everything in the checklist below.** Then grep for leftovers:

```bash
grep -rn -i "rajat\|leiden\|fizz\|november\|\b23\b\|\b22\b" --exclude-dir=node_modules --exclude-dir=.git .
```

Fix every hit that is party copy. Ignore numbers inside shader math and geometry in `bar.js` (things like `23.17`, `.023`).

**3. Check it:** `npm test`, then `npm run dev` and open http://localhost:5173. Walk the door, pick a drink, say yes, and check the WhatsApp link (`#sendBtn` href) has their number and words. Try both themes and a phone-sized window.

**4. Tell them** what you changed, what they still need to do (Vercel Blob + `HOST_KEY`, see README §3), and anything you couldn't check.

## The checklist: every spot with party-specific content

### `index.html`
| Spot | How to find it | Notes |
|---|---|---|
| `PARTY` config | `var PARTY = {` | host, age, day (YYYY-MM-DD), dayLabel, dayShort, time, place, mapQuery, timeZone, whatsapp, title (calendar event name), hours (party length), sheetUrl. Most of the page reads from here. |
| `PARTY.sheetUrl` | | Their Apps Script web-app URL (ends in `/exec`). You can't create it for them: walk them through README §3 Option A, then paste their URL in. Empty means answers go to `/api/rsvp` on Vercel. |
| Tab title + link preview | `<title>`, `meta name="description"`, `og:title`, `og:description` | Hard-coded; not read from `PARTY`. |
| Link-preview image | `og:image` | Points at this repo's demo; switch it to `https://<their-site>/docs/social-preview.jpg` once deployed (or their own picture, 1280×640). |
| Door headline fallback | `id="doorTitle"` | JS overwrites it from `PARTY.age`; keep the HTML in sync anyway. |
| Door subtitle | `id="doorLead"` | "Come help me pretend I'm still 22." Rewrite for their age. |
| Send button fallback | `id="sendBtn"` | JS sets "Tell <host>"; keep the HTML in sync. |
| Spirit jokes | `<span class="nt">` inside each `data-spirit` button | |
| Mixer/serve jokes | `var QUIP2` | The mango line mentions Leiden + November. |
| Other copy | the `<section>`s, `message()`, `render()` (toast text), host page | "See you Saturday" comes from `PARTY.dayShort`. |
| Dress code | search `Dress code:` | **Two** copies (door + under the date). Spooky-only via `.spooky-only`. |
| Default theme | the inline script near `<meta name="theme-color">` | `\|\| "classic"`; switch to `"spooky"` if they want, and flip the `#themeToggle` button's starting icon/label/aria-pressed to match. |
| Shopping-list maths | `drawRsvps()`: `PER`, `SHOT`, `TOP` | Drinks per guest, ml per pour. |

### `bar.js`
| Spot | How to find it | Notes |
|---|---|---|
| Bottle labels | `label: {` lines in `BOTTLES` | `top`, `big`, `sub` texts are painted on the 3D bottles. Keep them short (≈12 chars for `top`, ≈8 for `big`). |

### Elsewhere
| File | Spot |
|---|---|
| `package.json` | `name`, `description` |
| `api/rsvp.js` | first-line comment mentions "Tell Rajat" |
| `README.md` | title and examples, if they're publishing their own copy |

## Changing the drinks

Renaming a drink's **label** is just text: the button text in `index.html`, plus `label`/`word` in `SPIRITS` / `MIXERS` there. Its id (`whiskey`, `cola`, ...) can stay.

Adding, removing or re-ID-ing a drink touches all of these. Keep them in step:

1. `index.html`: the button (`data-spirit="..."` / `data-mixer="..."` with its `--c` dot colour), `SPIRITS` or `MIXERS`, `QUIP2` (mixers).
2. `api/rsvp.js` **and** `google-sheet/Code.gs`: the `SPIRITS` / `SERVES` (and `MIXERS`) allow-lists. Answers with unknown ids are rejected. In `Code.gs` the **Shopping list** tab is built from the same lists. If they already set up their sheet, tell them to delete the Shopping list tab (it rebuilds on the next answer) and redeploy the script as a new version.
3. `bar.js`:
   - `SPIRITS` / `MIXER_KEYS` arrays
   - `LIQ` (liquid colour + opacity)
   - `MIXER_HEX` (mixer bottle band/cap colour), `FIZZY` (bubbles)
   - for a spirit: a `BOTTLES` entry (shape, cap, glass tint, label)
   - The back bar lines up exactly **4** spirit bottles (`lineupX` spaces them at `.14 + .24 * i`). For 3 or 5, change that spacing so they fit.
4. `test/rsvp.test.js` and `test/sheet.test.js` if you renamed ids they use (`whiskey`, `rum`, `gin`, `cola`, `tonic`).

Then run the drink through once in the browser: the pour, the colour, the clink.

## Not a birthday?

`PARTY.age` drives "I'm turning 23." (door, JS) and "Happy 23rd!" (the "can't come" WhatsApp message, `message()`). For a housewarming or any other party, change those two strings in the JS. Also change `id="doorTitle"` and `id="doorLead"` in the HTML, and the `RESERVE 23` / `No. 23` bottle labels.

## Rules

- **Keep the tone they ask for.** The default voice is a friend roasting you. Don't sand it down unless asked.
- **Never put a real phone number, password or `HOST_KEY` in a commit** unless they say so. `HOST_KEY` belongs in Vercel's environment variables. Locally the host password is `letmein`, and only off-Vercel.
- **Don't restructure.** The whole page is deliberately one `index.html` plus `bar.js`. Change values and text, not architecture.
- Text from guests (names, songs) is always set with `textContent`, never `innerHTML`. Keep it that way.
- The WhatsApp link only uses the digits of `PARTY.whatsapp`. A placeholder with letters gives a broken link, so check it.
- Leave `.data/` (local test answers) and `node_modules/` out of commits. `.gitignore` already does.
