import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getSesion, puedeEditar } from "@/lib/sesion";
import { fmtFecha, fmtNum } from "@/lib/formato";
import { Cargando, Titulo, Vacio, Volver } from "@/components/ui";
import { CAMPOS_OBRA, type Obra } from "./tipos";

export default function ObrasPage() {
  return (
    <div className="p-5 space-y-4">
      <Volver />
      <Suspense fallback={<Cargando />}>
        <ListaObras />
      </Suspense>
    </div>
  );
}

async function ListaObras() {
  const sesion = await getSesion();
  const supabase = await createClient();
  const { data, error } = await supabase.from("obras").select(CAMPOS_OBRA).order("created_at", { ascending: false });
  if (error) return <p className="aviso-error">No se pudieron leer las obras.</p>;
  const obras = (data ?? []) as Obra[];
  const editar = puedeEditar(sesion);

  return (
    <>
      <Titulo accion={editar && <Link href="/obras/nueva" className="btn-pri">+ Nueva</Link>}>Obras</Titulo>
      {obras.length === 0 ? (
        <Vacio>Todavía no hay obras. {editar && "Tocá «+ Nueva» para cargar la primera."}</Vacio>
      ) : (
        <ul className="space-y-3">
          {obras.map((o) => (
            <li key={o.id}>
              <Link href={`/obras/${o.id}`} className="flex gap-3 rounded-md border border-line p-4 hover:border-brick">
                <span className="cifra shrink-0 self-start rounded bg-band px-2 py-1 text-sm text-white">{o.codigo}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold truncate">{o.nombre}</span>
                  <span className="block text-sm text-mut truncate">{o.ubicacion ?? "Sin ubicación"}</span>
                  <span className="cifra mt-1 flex gap-4 text-sm text-mut">
                    <span>{o.superficie_m2 ? `${fmtNum(o.superficie_m2, 0)} m²` : "— m²"}</span>
                    <span>Inicio {fmtFecha(o.inicio)}</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
