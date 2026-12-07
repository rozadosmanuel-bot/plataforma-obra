import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSesion, puedeEditar } from "@/lib/sesion";
import { Cargando, Titulo, Volver } from "@/components/ui";
import { BotonBorrar } from "@/components/boton-borrar";
import { FormConsultor } from "../form-consultor";
import { borrarConsultor } from "../acciones";
import { CAMPOS_CONSULTOR, type Consultor } from "../tipos";

export default function ConsultorPage({ params }: PageProps<"/consultores/[id]">) {
  return (
    <div className="p-5 space-y-4">
      <Volver href="/consultores" texto="Consultores" />
      <Suspense fallback={<Cargando />}>
        <EditarConsultor params={params} />
      </Suspense>
    </div>
  );
}

async function EditarConsultor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [{ data }, sesion] = await Promise.all([
    supabase.from("consultores").select(CAMPOS_CONSULTOR).eq("id", id).maybeSingle(),
    getSesion(),
  ]);
  if (!data) notFound();
  const c = data as Consultor;

  if (!puedeEditar(sesion)) return <Titulo>{c.nombre}</Titulo>;
  return (
    <>
      <Titulo>Editar consultor</Titulo>
      <FormConsultor consultor={c} />
      <div className="pt-6 border-t border-line">
        <BotonBorrar
          accion={borrarConsultor.bind(null, c.id)}
          texto="Borrar consultor"
          pregunta={`¿Borrar a ${c.nombre}?\n\nSus observaciones y transmittals se conservan, sin el nombre del consultor.`}
        />
      </div>
    </>
  );
}
