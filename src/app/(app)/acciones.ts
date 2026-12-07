"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// Primer ingreso: crea el estudio y deja al usuario como admin.
export async function crearEstudio(_prev: string | null, form: FormData): Promise<string | null> {
  const nombre = String(form.get("nombre") ?? "").trim();
  if (!nombre) return "Poné el nombre del estudio.";
  const supabase = await createClient();
  const { error } = await supabase.rpc("crear_estudio", { p_nombre: nombre });
  if (error) return "No se pudo crear el estudio. Probá de nuevo.";
  revalidatePath("/", "layout");
  return null;
}
