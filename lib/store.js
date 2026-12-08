// Where RSVPs live. On Vercel: one private JSON blob per guest in Vercel Blob (rsvps/<name>-<browser id>.json),
// so a guest who changes their mind overwrites their own row, and two guests with the same name don't collide. Locally, without a Blob token: .data/rsvps.json.
import { put, list, get } from "@vercel/blob";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const PREFIX = "rsvps/";
const LOCAL_FILE = path.join(process.cwd(), ".data", "rsvps.json");
const onVercel = !!process.env.VERCEL;
const useBlob = !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

export class StoreUnavailable extends Error {}

export function guestKey(name) {
  return String(name).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "guest";
}

async function readLocal() {
  try { return JSON.parse(await readFile(LOCAL_FILE, "utf8")); } catch { return {}; }
}

export async function saveRsvp(row, id) {
  const key = guestKey(row.guest) + "-" + id;
  if (useBlob) {
    await put(PREFIX + key + ".json", JSON.stringify(row), {
      access: "private", contentType: "application/json", addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60,
    });
    return;
  }
  if (onVercel) throw new StoreUnavailable("No Blob store connected to this project.");
  const all = await readLocal();
  all[key] = row;
  await mkdir(path.dirname(LOCAL_FILE), { recursive: true });
  await writeFile(LOCAL_FILE, JSON.stringify(all, null, 2));
}

export async function allRsvps() {
  if (useBlob) {
    const blobs = [];
    let cursor;
    do {
      const page = await list({ prefix: PREFIX, cursor, limit: 1000 });
      blobs.push(...page.blobs);
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    const rows = await Promise.all(blobs.map(async (b) => {
      const r = await get(b.pathname, { access: "private", useCache: false });
      if (!r || r.statusCode !== 200) return null;
      try { return JSON.parse(await new Response(r.stream).text()); } catch { return null; }
    }));
    return rows.filter(Boolean);
  }
  if (onVercel) throw new StoreUnavailable("No Blob store connected to this project.");
  return Object.values(await readLocal());
}
