// Lee las variables públicas de Supabase. Si faltan, devuelve null
// para que la app muestre un aviso en vez de romperse.
export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || url.includes("xxxx") || key.includes("xxxx")) return null; // vacías o de ejemplo
  return { url, key };
}
