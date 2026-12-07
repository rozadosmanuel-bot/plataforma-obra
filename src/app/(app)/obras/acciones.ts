"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { estudioEditable } from "@/lib/sesion";
import { leerNum, leerTexto } from "@/lib/formato";
import type { EstadoForm } from "./tipos";

export async function guardarObra(id: string | null, prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  const valores = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
  const falla = (error: string): EstadoForm => ({ error, valores, intento: prev.intento + 1 });

  const est = await estudioEditable();
  if ("error" in est) return falla(est.error);

  const nombre = leerTexto(form.get("nombre"));
  const codigo = String(form.get("codigo") ?? "").trim().toUpperCase();
  const superficie = leerNum(form.get("superficie_m2"));
  const gg = leerNum(form.get("gg_pct"));
  const ben = leerNum(form.get("beneficio_pct"));
  const iva = leerNum(form.get("iva_pct"));

  if (!nombre) return falla("Poné el nombre de la obra.");
  if (!/^[A-Z0-9]{1,8}$/.test(codigo)) return falla("El código va con letras y números, sin espacios (máx. 8). Ej.: CV");
  if (superficie !== null && !(superficie > 0)) return falla("La superficie tiene que ser un número mayor a 0.");
  for (const [n, v] of [["Gastos generales", gg], ["Beneficio", ben], ["IVA", iva]] as const) {
    if (v === null || Number.isNaN(v) || v < 0 || v > 100) return falla(`${n}: poné un porcentaje entre 0 y 100.`);
  }

  const datos = {
    nombre,
    codigo,
    ubicacion: leerTexto(form.get("ubicacion")),
    superficie_m2: superficie,
    inicio: leerTexto(form.get("inicio")),
    gg_pct: gg,
    beneficio_pct: ben,
    iva_pct: iva,
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("obras").update(datos).eq("id", id)
    : await supabase.from("obras").insert({ ...datos, estudio_id: est.id });

  if (error) {
    if (error.code === "23505") return falla(`Ya existe una obra con el código ${codigo}.`);
    return falla("No se pudo guardar. Probá de nuevo.");
  }
  revalidatePath("/obras");
  redirect("/obras");
}

export async function borrarObra(id: string) {
  const est = await estudioEditable();
  if ("error" in est) throw new Error(est.error);
  const supabase = await createClient();
  const { error } = await supabase.from("obras").delete().eq("id", id);
  if (error) throw new Error("No se pudo borrar la obra.");
  revalidatePath("/obras");
  redirect("/obras");
}
