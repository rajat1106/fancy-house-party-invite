# Fancy House Party Invite

**A free, open-source party invitation website with a 3D bar, RSVP and a shopping list.** It works as a birthday invite, a Halloween party invite or a house party invite: send one link, and guests pick a drink, watch it poured in 3D and RSVP on WhatsApp.

**[▶ Try the live demo](https://rajat1106.github.io/fancy-house-party-invite/)** · [Make your own](#1-make-it-yours-5-minutes) · [Deploy free on Vercel](#3-put-it-online-free-on-vercel)

![A 3D bar: a whiskey bottle pouring into a glass of ice, with the drink choices beside it](docs/screenshots/classic-pour.jpg)

A party invite that's actually fun to open. Guests give their name, pick a drink, and watch a 3D bar pour it: ice drops in, the bottle tips, the mixer tops it up. If they say yes, two glasses clink. If they say no, the glass drains. Then they RSVP over WhatsApp with one tap.

Every answer is also saved, so you get a private host page with a **shopping list**: how many bottles of each spirit, mixer and ice to buy.

It comes in two looks, with a toggle in the corner: 🥂 **Classic** (a calm cocktail bar, the default) and 🎃 **Spooky** (moon, bats, lightning, a jack-o'-lantern) for Halloween.

> **Get your own copy:** press **Use this template** at the top of this page (or fork it). Then open it in [Claude Code](https://claude.com/claude-code) and say *"Make this invite mine."* It reads [CLAUDE.md](CLAUDE.md), asks you a few questions, and changes everything for you.

## See it

| The door | Pick your poison |
|---|---|
| ![The door: "I'm turning 23." with the date, the venue and a name box](docs/screenshots/classic-door.jpg) | ![Four 3D bottles on a mirror bar, with the list of spirits beside them](docs/screenshots/classic-bar.jpg) |
| **Say yes and the glasses clink** | **Your back office with the shopping list** |
| ![Two highballs of whiskey and cola meeting in the middle of the bar](docs/screenshots/classic-clink.jpg) | ![The host page: 5 coming, 1 bailing, and how many bottles of each spirit and mixer to buy](docs/screenshots/host-page.jpg) |
| **Flip the toggle for spooky mode** | **The mixer swoops in and tops it up** |
| ![The spooky bar: the same bottles under a full moon with bats, a cobweb and a jack-o'-lantern](docs/screenshots/spooky-bar.jpg) | ![A bottle of tonic pouring into a gin and tonic in spooky mode](docs/screenshots/spooky-pour.jpg) |

<p align="center"><img src="docs/screenshots/phone-classic.jpg" width="300" alt="On a phone: the bar fills the top of the screen and the choices sit in a sheet below"><br><em>Made for phones: that's where your guests will open it.</em></p>

---

## 1. Make it yours (5 minutes)

### The must-changes

Open `index.html` and find the `PARTY` block, near the top of the first `<script>`:

```js
var PARTY = {
  host: "Rajat",                  // your first name: "Tell Rajat", "Rajat, it's Anna..."
  age: 23,                        // "I'm turning 23."
  day: "2027-10-30",              // YYYY-MM-DD, drives the countdown
  dayLabel: "Saturday 30 October",
  dayShort: "Saturday",           // used in "See you Saturday"
  time: "20:00",
  place: "The Fizz, Leiden",      // shown on the invite
  mapQuery: "The Fizz Leiden",    // what "Find it" searches on Google Maps
  timeZone: "Europe/Amsterdam",   // the party's time zone, for the countdown
  whatsapp: "+31-zxcvsdfvfdsv"    // YOUR number, country code first: "+31 6 12345678"
};
```

That alone changes the door, the date line, the countdown, the map link and the WhatsApp message.

⚠️ The WhatsApp number in the repo is a fake placeholder. Until you put your real one in, "Tell Rajat" goes nowhere.

### The nice-to-changes

These still say "Rajat" or mention Leiden, 22 and 23. Search for them and change them:

| What | Where |
|---|---|
| Browser tab title and link preview | `index.html`, the `<title>` and `<meta>` tags at the top |
| Door subtitle "Come help me pretend I'm still 22." | `index.html`, `id="doorLead"` |
| Bottle labels ("RAJAT BAY", "RESERVE 23", "LEIDEN Dry Gin", "No. 23") | `bar.js`, the `label:` lines in `BOTTLES` |
| The mango joke mentions Leiden and November | `index.html`, `QUIP2` |
| Dress code (spooky only) | `index.html`, search for `Dress code:` (2 places) |
| Default look: classic or spooky | `index.html`, the small script near the top: `\|\| "classic"` → `\|\| "spooky"`, and the toggle button's starting label |
| Package name | `package.json`, `name` and `description` |

### The jokes

All the roast lines are plain text in `index.html`. Edit them freely:
- **Spirit picks** ("Gin? Whose mum let you in?"): in the `<span class="nt">` inside each spirit button
- **Mixer and serve picks** ("Bitter. Like your ex."): the `QUIP2` object
- **Headlines, buttons, the RSVP answers and the toast**: plain HTML, or the `render()` function

### Want different drinks?

Renaming is easy, but adding or removing a drink touches several files. Ask Claude to do it, because [CLAUDE.md](CLAUDE.md) lists every spot. Or do it by hand: the button in `index.html`, the `SPIRITS` / `MIXERS` lists in `index.html`, `api/rsvp.js` and `bar.js`, plus the bottle model and colours in `bar.js`.

---

## 2. Try it on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173. Answers are saved to `.data/rsvps.json`.

- **Host page:** http://localhost:5173/#host (local password: `letmein`)
- **Tests:** `npm test`

---

## 3. Put it online (free, on Vercel)

1. Push your copy to GitHub and import it at [vercel.com/new](https://vercel.com/new). No build settings are needed.
2. In the Vercel project, go to **Storage → Create → Blob** and connect it. That's where the RSVPs are saved.
3. In **Settings → Environment Variables**, add `HOST_KEY`: the password for your host page. Pick something only you know.
4. Redeploy.

---

## 4. Invite people

- **One link for everyone:** share `https://your-site/`. Guests type their name at the door.
- **A personal link per guest:** open `https://your-site/#host`, paste your guest list (one name per line), and press **Make links**. `https://your-site/#Anna` greets Anna by name and skips the name box.
- **Your back office:** `https://your-site/#host` shows who's coming, a shopping list, every order with song requests, whether they texted you, and a CSV download.

The shopping list assumes about 4 drinks per guest, 40 ml of spirit and 150 ml of mixer each. You can change that in `drawRsvps()` in `index.html`.

---

## What's in the box

| File | What it does |
|---|---|
| `index.html` | The whole page: the text, the jokes, the steps, the host page, the themes |
| `bar.js` | The 3D bar (Three.js): bottles, glasses, pouring, clinking, the spooky extras |
| `api/rsvp.js` | Saves a guest's answer |
| `api/rsvps.js` | Gives the host page everyone's answers (password protected) |
| `lib/store.js` | Where answers live: Vercel Blob online, `.data/` locally |
| `dev-server.mjs` | The local server for `npm run dev` |
| `test/rsvp.test.js` | Tests for saving answers |
| `CLAUDE.md` | Instructions for Claude Code to customise this for you |
| `docs/screenshots/` | The pictures in this README |
| `docs/social-preview.jpg` | The picture that shows when the link is shared |

## Good to know

- Each guest's answer is saved under their name plus a random ID kept in their browser. So two Annas don't overwrite each other, and a guest who changes their mind updates their own row. If the same guest answers on two phones, they show up twice.
- Guests can switch spooky and classic themselves. Their browser remembers the choice.

## Why this exists

Paper invites get lost, event pages feel like admin, and a WhatsApp group chat is chaos. This is a digital party invitation that guests actually play with. And you find out what to buy before the party, not at the shop.

Good for: birthday parties, Halloween parties, house parties, housewarmings, game nights, New Year's Eve, or any party with a bar.

## License

[MIT](LICENSE). Use it for your own party, change anything, and share it. Credit is nice but not required.

Built with [Three.js](https://threejs.org) and [Vercel](https://vercel.com). Fonts: Bodoni Moda, Jost and Creepster from Google Fonts.
