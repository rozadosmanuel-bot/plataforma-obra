"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Estado = { paso: "mail" | "codigo"; email: string; error?: string };

async function origen() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return h.get("origin") ?? `${proto}://${host}`;
}

// Paso 1: manda el mail con el código (y el enlace) para entrar.
export async function enviarCodigo(_prev: Estado, form: FormData): Promise<Estado> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { paso: "mail", email, error: "Revisá el mail." };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${await origen()}/auth/callback` },
  });
  if (error) {
    const limite = error.status === 429 || /rate limit/i.test(error.message);
    return {
      paso: "mail",
      email,
      error: limite ? "Se pidieron muchos mails seguidos. Esperá unos minutos." : "No se pudo enviar el mail.",
    };
  }
  return { paso: "codigo", email };
}

// Paso 2: valida el código que llegó por mail.
export async function verificarCodigo(_prev: Estado, form: FormData): Promise<Estado> {
  const email = String(form.get("email") ?? "");
  const token = String(form.get("codigo") ?? "").replace(/\D/g, "");
  if (token.length < 6) return { paso: "codigo", email, error: "El código tiene 6 dígitos o más." };
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) return { paso: "codigo", email, error: "Código incorrecto o vencido. Pedí uno nuevo." };
  redirect("/");
}

export async function entrarConGoogle() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await origen()}/auth/callback` },
  });
  if (error || !data.url) redirect("/login?error=google");
  redirect(data.url);
}

export async function salir() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
