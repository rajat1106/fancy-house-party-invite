# Rajat's Birthday Bar

A party invite: guests give their name, pick a drink, watch it get poured, and RSVP over WhatsApp.
Every answer is also saved, so you know what to buy.

## Change the party details

Top of the first `<script>` in `index.html`, the `PARTY` object: date, time, place, map search, WhatsApp number.

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:5173. The host page is http://localhost:5173/#host (local password: `letmein`).
Local RSVPs are saved to `.data/rsvps.json`.

## Links for guests

- `https://your-site/#Anna` opens with Anna's name already at the door.
- `https://your-site/#host` is your back office: the shopping list, every order, a CSV download, and a maker for guest links.

## Deploy on Vercel

1. Push this folder to GitHub and import it in Vercel (or run `vercel` from the folder).
2. In the project, go to **Storage → Create → Blob** and connect it. This adds `BLOB_READ_WRITE_TOKEN`.
3. In **Settings → Environment Variables**, add `HOST_KEY` with a password only you know.
4. Redeploy.
