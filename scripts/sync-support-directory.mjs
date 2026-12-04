// Copies the official support directory from the backend into src/data/support-directory.json.
// Usage: BACKEND_URL=https://<host>/api/v1 npm run directory:sync   (default: http://127.0.0.1:8000/api/v1)
// The file is a snapshot of `GET /public/centers`, used by the offline demo and as a fallback when the
// backend is unreachable. The source of truth stays Himaya_Backend/resources/data/beni_mellal_khenifra_services.json.
import { writeFile } from "node:fs/promises";

const base = (process.env.BACKEND_URL ?? "http://127.0.0.1:8000/api/v1").replace(/\/+$/, "");
const target = new URL("../src/data/support-directory.json", import.meta.url);

const response = await fetch(`${base}/public/centers`, { headers: { Accept: "application/json" } });
if (!response.ok) throw new Error(`GET ${base}/public/centers answered ${response.status}`);

const { data } = await response.json();
if (!Array.isArray(data) || data.length === 0) throw new Error("The backend returned no directory entries");

// Refuse placeholder contacts: only real Moroccan numbers or the national emergency numbers.
const REAL_PHONE = /^(0[5-7]\d{8}|19|177)$/;
for (const entry of data) {
  for (const phone of entry.phones) {
    if (!REAL_PHONE.test(phone)) throw new Error(`Unexpected phone "${phone}" in "${entry.name}"`);
  }
}

const entries = data.map(({ id, category, name, province, city, address, phones, email, website, latitude, longitude }) => ({
  id,
  category,
  name,
  province,
  city,
  address,
  phones,
  email,
  website,
  latitude,
  longitude,
}));

await writeFile(target, `${JSON.stringify(entries, null, 2)}\n`, "utf8");
console.log(`Wrote ${entries.length} directory entries to src/data/support-directory.json`);
