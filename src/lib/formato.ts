// Formatos para Argentina (es-AR).
const nf = (dec: number) => new Intl.NumberFormat("es-AR", { minimumFractionDigits: dec, maximumFractionDigits: dec });

export const fmtNum = (n: number | null | undefined, dec = 0) => (n == null ? "—" : nf(dec).format(n));
export const fmtPesos = (n: number | null | undefined) =>
  n == null ? "—" : new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(n);

// "2026-03-05" → "05/03/2026" (sin pasar por zona horaria)
export const fmtFecha = (iso: string | null | undefined) => {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
};

// Lee números escritos a la argentina: "1.250,5" → 1250.5 · "120,5" → 120.5 · "1.200" → 1200
export function leerNum(v: FormDataEntryValue | null): number | null {
  let s = String(v ?? "").trim().replace(/\s|\$|%/g, "");
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

// Texto opcional: vacío → null
export const leerTexto = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  return s ? s : null;
};
