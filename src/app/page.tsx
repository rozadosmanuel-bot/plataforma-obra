import { Suspense } from "react";
import { connection } from "next/server";
import { supabaseEnv } from "@/lib/supabase/env";

// Página de prueba de la Etapa 0: confirma que la app corre y que llega a Supabase.
async function estadoSupabase(): Promise<{ ok: boolean; texto: string }> {
  await connection(); // se verifica en cada visita, no al compilar
  const env = supabaseEnv();
  if (!env) return { ok: false, texto: "Faltan las variables de Supabase (.env.local o Vercel)." };
  try {
    const r = await fetch(`${env.url}/auth/v1/health`, {
      headers: { apikey: env.key },
      cache: "no-store",
    });
    if (r.ok) return { ok: true, texto: "Conectado a Supabase." };
    return { ok: false, texto: `Supabase respondió ${r.status}. Revisá la URL y la clave pública.` };
  } catch {
    return { ok: false, texto: "No se pudo llegar a Supabase. Revisá la URL." };
  }
}

async function EstadoSupabase() {
  const estado = await estadoSupabase();
  return (
    <div className={`border rounded-md p-4 ${estado.ok ? "border-ok text-ok" : "border-warn text-warn"}`}>
      <span className="cifra text-xs uppercase tracking-wider">Supabase</span>
      <p className="font-medium">{estado.texto}</p>
    </div>
  );
}

export default function Home() {
  return (
    <main className="flex-1 flex flex-col">
      <header className="bg-band text-white px-5 py-4 border-b-4 border-brick">
        <p className="cifra text-xs tracking-widest uppercase opacity-70">Etapa 0 · Base del proyecto</p>
        <h1 className="text-xl font-semibold">Plataforma de Obra</h1>
      </header>
      <section className="p-5 max-w-xl w-full mx-auto space-y-4">
        <h2 className="text-3xl font-semibold">Hola 👷</h2>
        <p className="text-mut">La app está corriendo. En la Etapa 1 se agrega el login y la creación del estudio.</p>
        <Suspense fallback={<p className="text-mut">Verificando Supabase…</p>}>
          <EstadoSupabase />
        </Suspense>
      </section>
    </main>
  );
}
