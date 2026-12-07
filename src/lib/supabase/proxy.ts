import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "./env";

// Rutas que se pueden ver sin iniciar sesión.
const PUBLICAS = ["/login", "/auth"];

// Refresca la sesión de Supabase en cada pedido (se usa desde src/proxy.ts)
// y manda al login a quien no inició sesión.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const env = supabaseEnv();
  if (!env) return response;

  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const logueado = Boolean(data?.claims?.sub);
  const path = request.nextUrl.pathname;
  const publica = PUBLICAS.some((p) => path === p || path.startsWith(p + "/"));

  if (!logueado && !publica) return redirigir(request, response, "/login");
  if (logueado && path === "/login") return redirigir(request, response, "/");
  return response;
}

// Redirige conservando las cookies de sesión que Supabase haya renovado.
function redirigir(request: NextRequest, response: NextResponse, destino: string) {
  const url = request.nextUrl.clone();
  url.pathname = destino;
  url.search = "";
  const r = NextResponse.redirect(url);
  response.cookies.getAll().forEach((c) => r.cookies.set(c));
  return r;
}
