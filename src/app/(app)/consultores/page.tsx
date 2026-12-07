import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getSesion, puedeEditar } from "@/lib/sesion";
import { DISCIPLINAS, esDisciplina } from "@/lib/disciplinas";
import { Cargando, Titulo, Vacio, Volver } from "@/components/ui";
import { CAMPOS_CONSULTOR, type Consultor } from "./tipos";

export default function ConsultoresPage() {
  return (
    <div className="p-5 space-y-4">
      <Volver />
      <Suspense fallback={<Cargando />}>
        <ListaConsultores />
      </Suspense>
    </div>
  );
}

async function ListaConsultores() {
  const sesion = await getSesion();
  const supabase = await createClient();
  const { data, error } = await supabase.from("consultores").select(CAMPOS_CONSULTOR).order("nombre");
  if (error) return <p className="aviso-error">No se pudieron leer los consultores.</p>;
  const lista = (data ?? []) as Consultor[];
  const editar = puedeEditar(sesion);

  return (
    <>
      <Titulo accion={editar && <Link href="/consultores/nuevo" className="btn-pri">+ Nuevo</Link>}>Consultores</Titulo>
      {lista.length === 0 ? (
        <Vacio>Todavía no hay consultores. {editar && "Tocá «+ Nuevo» para cargar el primero."}</Vacio>
      ) : (
        <ul className="space-y-3">
          {lista.map((c) => (
            <li key={c.id} className="rounded-md border border-line">
              <Link href={`/consultores/${c.id}`} className="flex gap-3 p-4 pb-2">
                <span className="cifra shrink-0 self-start rounded bg-soft border border-line px-2 py-1 text-sm">{c.disciplina ?? "—"}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold truncate">{c.nombre}</span>
                  <span className="block text-sm text-mut truncate">
                    {[c.empresa, c.disciplina && esDisciplina(c.disciplina) ? DISCIPLINAS[c.disciplina] : null].filter(Boolean).join(" · ") || "—"}
                  </span>
                </span>
              </Link>
              {(c.telefono || c.email) && (
                <div className="flex gap-2 px-4 pb-3 text-sm">
                  {c.telefono && <a href={`tel:${c.telefono.replace(/[^\d+]/g, "")}`} className="btn py-1 min-h-9 flex-1">Llamar</a>}
                  {c.telefono && <a href={`https://wa.me/${c.telefono.replace(/\D/g, "")}`} className="btn py-1 min-h-9 flex-1">WhatsApp</a>}
                  {c.email && <a href={`mailto:${c.email}`} className="btn py-1 min-h-9 flex-1">Mail</a>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
