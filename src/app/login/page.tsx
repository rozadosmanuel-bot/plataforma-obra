import { Suspense } from "react";
import type { Metadata } from "next";
import { FormLogin } from "./form-login";

export const metadata: Metadata = { title: "Entrar · Plataforma de Obra" };

export default function LoginPage() {
  return (
    <main className="flex-1 flex flex-col">
      <header className="bg-band text-white px-5 pt-10 pb-6 border-b-4 border-brick">
        <p className="cifra text-xs tracking-widest uppercase opacity-70">Documentación · Costos · Planificación</p>
        <h1 className="text-2xl font-semibold">Plataforma de Obra</h1>
      </header>
      <section className="p-5 w-full max-w-sm mx-auto">
        <Suspense>
          <FormLogin />
        </Suspense>
      </section>
    </main>
  );
}
