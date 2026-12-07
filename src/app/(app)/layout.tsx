import { Suspense } from "react";
import { connection } from "next/server";
import { getSesion } from "@/lib/sesion";
import { supabaseEnv } from "@/lib/supabase/env";
import { salir } from "@/app/auth/acciones";
import { Bienvenida } from "./bienvenida";

const ROLES = { admin: "Admin", editor: "Editor", consultor: "Consultor" } as const;

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<Encabezado />}>
      <ConSesion>{children}</ConSesion>
    </Suspense>
  );
}

async function ConSesion({ children }: { children: React.ReactNode }) {
  await connection(); // la sesión se lee en cada visita, nunca al compilar
  if (!supabaseEnv()) {
    return (
      <>
        <Encabezado />
        <p className="aviso-error m-5">Faltan las variables de Supabase (.env.local o Vercel).</p>
      </>
    );
  }
  const s = await getSesion();
  if (!s.estudio) {
    return (
      <>
        <Encabezado conSalir />
        <Bienvenida email={s.email} />
      </>
    );
  }
  return (
    <>
      <Encabezado conSalir estudio={s.estudio.nombre} detalle={`${s.email} · ${ROLES[s.estudio.rol]}`} />
      <main className="flex-1 w-full max-w-3xl mx-auto">{children}</main>
    </>
  );
}

function Encabezado({ estudio, detalle, conSalir }: { estudio?: string; detalle?: string; conSalir?: boolean }) {
  return (
    <header className="bg-band text-white border-b-4 border-brick">
      <div className="max-w-3xl mx-auto px-5 py-4 flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <p className="cifra text-xs tracking-widest uppercase opacity-70">Plataforma de Obra</p>
          <h1 className="text-lg font-semibold truncate">{estudio ?? " "}</h1>
          {detalle && <p className="text-xs opacity-70 truncate">{detalle}</p>}
        </div>
        {conSalir && (
          <form action={salir}>
            <button className="text-sm border border-white/30 rounded-md px-3 py-2">Salir</button>
          </form>
        )}
      </div>
    </header>
  );
}
