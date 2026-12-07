import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Rol = "admin" | "editor" | "consultor";
export type Sesion = {
  email: string;
  estudio: { id: string; nombre: string; rol: Rol } | null;
};

// Usuario logueado y su estudio. Se calcula una sola vez por pedido.
export const getSesion = cache(async (): Promise<Sesion> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const { data, error } = await supabase
    .from("miembros")
    .select("rol, estudios(id, nombre)")
    .eq("user_id", auth.user.id)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer el estudio: ${error.message}`);

  const est = data?.estudios as unknown as { id: string; nombre: string } | null;
  return {
    email: auth.user.email ?? "",
    estudio: data && est ? { id: est.id, nombre: est.nombre, rol: data.rol as Rol } : null,
  };
});

// Para Server Actions: devuelve el estudio si el usuario puede editar, o un error legible.
export async function estudioEditable(): Promise<{ id: string } | { error: string }> {
  const s = await getSesion();
  if (!s.estudio) return { error: "Primero creá tu estudio." };
  if (s.estudio.rol === "consultor") return { error: "Tu usuario no tiene permiso para editar." };
  return { id: s.estudio.id };
}

export const puedeEditar = (s: Sesion) => s.estudio != null && s.estudio.rol !== "consultor";
