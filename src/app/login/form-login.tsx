"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { enviarCodigo, verificarCodigo, entrarConGoogle, type Estado } from "@/app/auth/acciones";

const ERRORES: Record<string, string> = {
  enlace: "El enlace no es válido o venció. Pedí un código nuevo.",
  google: "No se pudo entrar con Google.",
};

export function FormLogin() {
  const errorUrl = ERRORES[useSearchParams().get("error") ?? ""];
  const [estado, enviar, enviando] = useActionState(enviarCodigo, { paso: "mail", email: "" } as Estado);
  const [verif, verificar, verificando] = useActionState(verificarCodigo, { paso: "codigo", email: "" } as Estado);

  if (estado.paso === "codigo") {
    return (
      <form action={verificar} className="space-y-4">
        <input type="hidden" name="email" value={estado.email} />
        <h2 className="text-xl font-semibold">Revisá tu mail</h2>
        <p className="text-mut">
          Mandamos un código a <b className="text-ink">{estado.email}</b>. Escribilo acá o tocá el enlace del
          mail desde este mismo dispositivo.
        </p>
        <div>
          <label htmlFor="codigo" className="etiqueta">Código</label>
          <input
            id="codigo" name="codigo" inputMode="numeric" autoComplete="one-time-code" autoFocus required
            className="campo cifra text-2xl tracking-[0.4em] text-center" maxLength={10}
          />
        </div>
        {verif.error && <p className="aviso-error">{verif.error}</p>}
        <button className="btn-pri w-full" disabled={verificando}>{verificando ? "Verificando…" : "Entrar"}</button>
        <button type="button" className="btn w-full" onClick={() => location.reload()}>Usar otro mail</button>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <form action={enviar} className="space-y-4">
        <h2 className="text-xl font-semibold">Entrar</h2>
        <div>
          <label htmlFor="email" className="etiqueta">Mail</label>
          <input id="email" name="email" type="email" autoComplete="email" required defaultValue={estado.email} className="campo" />
        </div>
        {(estado.error || errorUrl) && <p className="aviso-error">{estado.error ?? errorUrl}</p>}
        <button className="btn-pri w-full" disabled={enviando}>{enviando ? "Enviando…" : "Recibir código por mail"}</button>
      </form>
      <div className="flex items-center gap-3 text-xs text-mut"><span className="h-px flex-1 bg-line" />o<span className="h-px flex-1 bg-line" /></div>
      <form action={entrarConGoogle}>
        <button className="btn w-full">
          <svg aria-hidden width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
          Entrar con Google
        </button>
      </form>
    </div>
  );
}
