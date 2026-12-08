# Fancy House Party Invite

**A free, open-source party invitation website with a 3D bar, RSVP and a shopping list.** It works as a birthday invite, a Halloween party invite or a house party invite: send one link, and guests pick a drink, watch it poured in 3D and RSVP on WhatsApp.

**[▶ Try the live demo](https://rajat1106.github.io/fancy-house-party-invite/)** · [Make your own](#1-make-it-yours-5-minutes) · [Get the answers in a Google Sheet](#3-put-it-online-and-collect-the-answers)

![A 3D bar: a whiskey bottle pouring into a glass of ice, with the drink choices beside it](docs/screenshots/classic-pour.jpg)

A party invite that's actually fun to open. Guests give their name, pick a drink, and watch a 3D bar pour it: ice drops in, the bottle tips, the mixer tops it up. If they say yes, two glasses clink. If they say no, the glass drains. Then they RSVP over WhatsApp with one tap.

Every answer lands in **your own Google Sheet** (with an email to you for each one), including a **shopping list** tab: how many bottles of each spirit, mixer and ice to buy. Guests who say yes get an **Add to calendar** button for Google, Apple or Outlook.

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
  timeZone: "Europe/Amsterdam",   // the party's time zone, for the countdown and calendar
  whatsapp: "+31-zxcvsdfvfdsv",   // YOUR number, country code first: "+31 6 12345678"
  title: "Rajat's 23rd birthday",  // the name of the calendar event
  hours: 5,                       // how long the party runs, for the calendar
  sheetUrl: ""                    // your Google Sheet link, see step 3
};
```

That alone changes the door, the date line, the countdown, the map link, the WhatsApp message and the calendar event.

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

## 3. Put it online and collect the answers

Pick one. **Option A** is free, needs no extra accounts beyond Google and GitHub, and puts everything in a spreadsheet.

### Option A: GitHub Pages + your Google Sheet (recommended)

Every answer becomes a row in your sheet, you get an email for each new one, and a **Shopping list** tab adds everything up.

**1. Make the sheet (5 minutes)**

1. Go to [sheets.new](https://sheets.new) and name the sheet, e.g. *Party RSVPs*.
2. Open **Extensions → Apps Script**. Delete the code that's there and paste in everything from [`google-sheet/Code.gs`](google-sheet/Code.gs). Press **Save**.
3. Press **Deploy → New deployment**. Click the gear next to *Select type* and choose **Web app**. Set:
   - **Execute as:** Me
   - **Who has access:** Anyone
4. Press **Deploy**, then **Authorize access** and pick your Google account. Google warns that the app isn't verified, because it's your own script, not a published app. Press **Advanced → Go to (your project) (unsafe)**, then **Allow**. It asks for two things: to write to this sheet, and to send you email.
5. Copy the **Web app URL** (it ends in `/exec`).

**2. Connect the invite**

Paste that URL into `sheetUrl` in the `PARTY` block of `index.html`:

```js
sheetUrl: "https://script.google.com/macros/s/AKfy.../exec"
```

**3. Put it online**

In your GitHub repo, go to **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and save. A minute later your invite is live at `https://<your-username>.github.io/<your-repo>/`.

**4. Test it before you send it**

Open your invite, answer it once yourself, and check that:
- a row appears in the **RSVPs** tab
- an email arrives ("🍸 Anna is coming")
- the **Shopping list** tab counts it

Then delete your test row.

**Good to know**
- Don't want emails? Set `EMAIL_ME = false` at the top of the script.
- If you change the script later, use **Deploy → Manage deployments → ✏️ → Version: New version**. The URL stays the same.
- Guests never see your sheet or your email address. The script's URL is visible in your invite's code, so someone could send it fake answers, but it only accepts well-formed RSVPs and can't read or change anything else in your Google account.

### Option B: Vercel, with the built-in host page

Prefer the host page on your own site (`your-site/#host`) with stats, a shopping list and a CSV download? Leave `sheetUrl` empty and deploy to Vercel in one click:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Frajat1106%2Ffancy-house-party-invite&project-name=my-party-invite&repository-name=my-party-invite&env=HOST_KEY&envDescription=A%20password%20for%20your%20host%20page%20(your-site%2F%23host).%20Pick%20something%20only%20you%20know.&envLink=https%3A%2F%2Fgithub.com%2Frajat1106%2Ffancy-house-party-invite%23option-b-vercel-with-the-built-in-host-page&stores=%5B%7B%22type%22%3A%22blob%22%2C%22access%22%3A%22private%22%7D%5D)

The button copies this repo to your GitHub, creates the **Blob** storage for the answers, and asks you for `HOST_KEY`, the password for your host page. Answer your invite once and check that you show up on `your-site/#host`. No email alerts with this option.

---

## 4. Invite people

- **One link for everyone:** share `https://your-site/`. Guests type their name at the door.
- **A personal link per guest:** open `https://your-site/#host`, paste your guest list (one name per line), and press **Make links**. `https://your-site/#Anna` greets Anna by name and skips the name box.
- **Your answers:** with the Google Sheet, open your sheet (and watch your inbox). With Vercel, open `https://your-site/#host` for who's coming, a shopping list, every order with song requests, whether they texted you, and a CSV download.
- **Their calendar:** guests who say yes get an *Add to calendar* button (Google, or an .ics file for Apple and Outlook) with the date, place and their drink.

The shopping list assumes about 4 drinks per guest, 40 ml of spirit and 150 ml of mixer each. Change it at the top of `google-sheet/Code.gs`, or in `drawRsvps()` in `index.html` for the Vercel host page.

---

## What's in the box

| File | What it does |
|---|---|
| `index.html` | The whole page: the text, the jokes, the steps, the host page, the themes |
| `bar.js` | The 3D bar (Three.js): bottles, glasses, pouring, clinking, the spooky extras |
| `google-sheet/Code.gs` | The script for your Google Sheet: saves answers, emails you, builds the shopping list |
| `api/rsvp.js` | (Vercel option) Saves a guest's answer |
| `api/rsvps.js` | (Vercel option) Gives the host page everyone's answers (password protected) |
| `lib/store.js` | (Vercel option) Where answers live: Vercel Blob online, `.data/` locally |
| `dev-server.mjs` | The local server for `npm run dev` |
| `test/` | Tests for saving answers, both the sheet script and the Vercel functions |
| `CLAUDE.md` | Instructions for Claude Code to customise this for you |
| `docs/screenshots/` | The pictures in this README |
| `docs/social-preview.jpg` | The picture that shows when the link is shared |

## Good to know

- Each guest's answer is saved under a random ID kept in their browser. So two Annas don't overwrite each other, and a guest who changes their mind updates their own row. If the same guest answers on two phones, they show up twice.
- Guests can switch spooky and classic themselves. Their browser remembers the choice.

## Why this exists

Paper invites get lost, event pages feel like admin, and a WhatsApp group chat is chaos. This is a digital party invitation that guests actually play with. And you find out what to buy before the party, not at the shop.

Good for: birthday parties, Halloween parties, house parties, housewarmings, game nights, New Year's Eve, or any party with a bar.

## License

[MIT](LICENSE). Use it for your own party, change anything, and share it. Credit is nice but not required.

Built with [Three.js](https://threejs.org), Google Apps Script and [Vercel](https://vercel.com). Fonts: Bodoni Moda, Jost and Creepster from Google Fonts.
