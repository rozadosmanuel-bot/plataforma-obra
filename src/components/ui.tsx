import Link from "next/link";

export function Volver({ href = "/", texto = "Menú" }: { href?: string; texto?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-sm text-mut py-2">
      ← {texto}
    </Link>
  );
}

export function Titulo({ children, accion }: { children: React.ReactNode; accion?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-xl font-semibold">{children}</h2>
      {accion}
    </div>
  );
}

export function Vacio({ children }: { children: React.ReactNode }) {
  return <div className="rounded-md border border-dashed border-line p-6 text-center text-mut">{children}</div>;
}

export function Cargando() {
  return <p className="text-mut py-6">Cargando…</p>;
}
