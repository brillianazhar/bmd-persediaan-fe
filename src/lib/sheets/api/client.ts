import { Baris, Update } from "@/type/sheetsType";
import { google, type sheets_v4 } from "googleapis";

const auth = new google.auth.JWT({
  email: process.env.GOOGLE_CLIENT_EMAIL,
  key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});
const sheets = google.sheets({ version: "v4", auth });

export function statusDari(e: unknown): number {
  if (typeof e !== "object" || e === null) return 0;
  const o = e as {
    code?: unknown;
    status?: unknown;
    response?: { status?: unknown };
  };
  return Number(o.response?.status ?? o.status ?? o.code) || 0;
}

const tidur = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function coba<T>(fn: () => Promise<T>, baca: boolean): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (e) {
      const st = statusDari(e);
      const ulang = st === 429 || (baca && st >= 500);
      if (!ulang || i >= 3) throw e;
      await tidur(1000 * 2 ** i + Math.random() * 300);
    }
  }
}

export function get(
  id: string,
  range: string,
  render = "UNFORMATTED_VALUE",
): Promise<Baris[]> {
  return coba(async () => {
    const r = await sheets.spreadsheets.values.get({
      spreadsheetId: id,
      range,
      valueRenderOption: render,
      dateTimeRenderOption: "SERIAL_NUMBER",
    });
    return (r.data.values ?? []) as Baris[];
  }, true);
}

// Banyak range dalam SATU request (dihitung 1 pembacaan). Urutan hasil = urutan range.
export function getMany(
  id: string,
  ranges: string[],
  render = "UNFORMATTED_VALUE",
): Promise<Baris[][]> {
  return coba(async () => {
    const r = await sheets.spreadsheets.values.batchGet({
      spreadsheetId: id,
      ranges,
      valueRenderOption: render,
      dateTimeRenderOption: "SERIAL_NUMBER",
    });
    return (r.data.valueRanges ?? []).map((v) => (v.values ?? []) as Baris[]);
  }, true);
}

// Tulis banyak range dalam satu request
export async function tulis(id: string, data: Update[]) {
  if (!data.length) return;
  await coba(
    () =>
      sheets.spreadsheets.values.batchUpdate({
        spreadsheetId: id,
        requestBody: { valueInputOption: "USER_ENTERED", data },
      }),
    false,
  );
}

export async function kosongkan(id: string, ranges: string[]) {
  if (!ranges.length) return;
  await coba(
    () =>
      sheets.spreadsheets.values.batchClear({
        spreadsheetId: id,
        requestBody: { ranges },
      }),
    false,
  );
}

// Sisip/hapus baris, urutkan, salin format
export async function ubahStruktur(
  id: string,
  requests: sheets_v4.Schema$Request[],
) {
  await coba(
    () =>
      sheets.spreadsheets.batchUpdate({
        spreadsheetId: id,
        requestBody: { requests },
      }),
    false,
  );
}

const gids = new Map<string, Record<string, number>>();
export async function gid(id: string, title: string) {
  if (!gids.has(id)) {
    const r = await coba(
      () =>
        sheets.spreadsheets.get({
          spreadsheetId: id,
          fields: "sheets.properties(sheetId,title)",
        }),
      true,
    );
    gids.set(
      id,
      Object.fromEntries(
        (r.data.sheets ?? []).map((s) => [
          s.properties?.title ?? "",
          s.properties?.sheetId ?? 0,
        ]),
      ),
    );
  }
  const v = gids.get(id)?.[title];
  if (v === undefined) throw new Error(`Sheet "${title}" tidak ditemukan`);
  return v;
}

// Antrian penulisan per spreadsheet (jalankan di server yang selalu hidup, bukan serverless)
const q = new Map<string, Promise<unknown>>();
export function serial<T>(id: string, fn: () => Promise<T>): Promise<T> {
  const p = (q.get(id) || Promise.resolve()).catch(() => {}).then(fn);
  q.set(id, p);
  return p;
}
