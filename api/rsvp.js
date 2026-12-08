// A guest's order and RSVP. The invite posts here when they answer, and again when they hit "Tell Rajat".
import { saveRsvp, StoreUnavailable } from "../lib/store.js";

const SPIRITS = ["whiskey", "rum", "gin", "vodka", "none"];
const SERVES = ["cola", "lime", "orange", "mango", "grape", "tonic", "soda", "ginger", "neat", "rocks"];
const clip = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Bad JSON" }, { status: 400 }); }

  const guest = clip(body.guest, 40);
  const spirit = SPIRITS.includes(body.spirit) ? body.spirit : null;
  const serve = SERVES.includes(body.serve) ? body.serve : null;
  const attending = body.attending === "yes" ? "yes" : body.attending === "no" ? "no" : null;
  // a random id the invite keeps per browser, so two guests with the same name get separate rows
  const id = typeof body.id === "string" && /^[a-z0-9-]{8,40}$/i.test(body.id) ? body.id.toLowerCase() : null;
  if (!id) return Response.json({ error: "Missing guest id" }, { status: 400 });
  if (!guest || !spirit || !serve || !attending) return Response.json({ error: "Missing name, drink or answer" }, { status: 400 });
  if (spirit === "none" && (serve === "neat" || serve === "rocks")) return Response.json({ error: "Neat what?" }, { status: 400 });

  const row = {
    guest, attending, spirit, serve,
    drink: clip(body.drink, 60),
    song: clip(body.song, 80),
    sentOnWhatsapp: !!body.sentOnWhatsapp,
    updatedAt: new Date().toISOString(),
  };
  try {
    await saveRsvp(row, id);
  } catch (err) {
    if (err instanceof StoreUnavailable) return Response.json({ error: err.message }, { status: 503 });
    console.error("rsvp save failed", err);
    return Response.json({ error: "Could not save" }, { status: 500 });
  }
  return Response.json({ ok: true });
}
