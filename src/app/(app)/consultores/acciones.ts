"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { estudioEditable } from "@/lib/sesion";
import { leerTexto } from "@/lib/formato";
import { esDisciplina } from "@/lib/disciplinas";
import type { EstadoForm } from "./tipos";

export async function guardarConsultor(id: string | null, prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  const valores = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
  const falla = (error: string): EstadoForm => ({ error, valores, intento: prev.intento + 1 });

  const est = await estudioEditable();
  if ("error" in est) return falla(est.error);

  const nombre = leerTexto(form.get("nombre"));
  const disciplina = leerTexto(form.get("disciplina"));
  const email = leerTexto(form.get("email"))?.toLowerCase() ?? null;
  if (!nombre) return falla("Poné el nombre del consultor.");
  if (disciplina && !esDisciplina(disciplina)) return falla("Elegí una disciplina de la lista.");
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return falla("Revisá el mail.");

  const datos = {
    nombre,
    empresa: leerTexto(form.get("empresa")),
    disciplina,
    email,
    telefono: leerTexto(form.get("telefono")),
  };
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("consultores").update(datos).eq("id", id)
    : await supabase.from("consultores").insert({ ...datos, estudio_id: est.id });
  if (error) return falla("No se pudo guardar. Probá de nuevo.");
  revalidatePath("/consultores");
  redirect("/consultores");
}

export async function borrarConsultor(id: string) {
  const est = await estudioEditable();
  if ("error" in est) throw new Error(est.error);
  const supabase = await createClient();
  const { error } = await supabase.from("consultores").delete().eq("id", id);
  if (error) throw new Error("No se pudo borrar el consultor.");
  revalidatePath("/consultores");
  redirect("/consultores");
}
