import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSesion, puedeEditar } from "@/lib/sesion";
import { Cargando, Titulo, Volver } from "@/components/ui";
import { BotonBorrar } from "@/components/boton-borrar";
import { FormObra } from "../form-obra";
import { borrarObra } from "../acciones";
import { CAMPOS_OBRA, type Obra } from "../tipos";

export default function ObraPage({ params }: PageProps<"/obras/[id]">) {
  return (
    <div className="p-5 space-y-4">
      <Volver href="/obras" texto="Obras" />
      <Suspense fallback={<Cargando />}>
        <EditarObra params={params} />
      </Suspense>
    </div>
  );
}

async function EditarObra({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [{ data }, sesion] = await Promise.all([
    supabase.from("obras").select(CAMPOS_OBRA).eq("id", id).maybeSingle(),
    getSesion(),
  ]);
  if (!data) notFound();
  const obra = data as Obra;

  if (!puedeEditar(sesion)) {
    return <Titulo>{obra.codigo} · {obra.nombre}</Titulo>;
  }
  return (
    <>
      <Titulo>Editar obra</Titulo>
      <FormObra obra={obra} />
      <div className="pt-6 border-t border-line">
        <BotonBorrar
          accion={borrarObra.bind(null, obra.id)}
          texto="Borrar obra"
          pregunta={`¿Borrar la obra ${obra.codigo} · ${obra.nombre}?\n\nSe borran también sus planos, revisiones, presupuesto, cronograma, certificados y tareas. No se puede deshacer.`}
        />
      </div>
    </>
  );
}
