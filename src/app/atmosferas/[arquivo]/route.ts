import { ATMOSPHERE_IDS, isAtmosphereId, renderAtmosphere } from "@/lib/atmospheres";

/** Arquivos gerados no build: <id>.svg (animado) e <id>-estatica.svg (sem animação). */
export function generateStaticParams() {
  return ATMOSPHERE_IDS.flatMap((id) => [{ arquivo: `${id}.svg` }, { arquivo: `${id}-estatica.svg` }]);
}

export async function GET(_request: Request, { params }: RouteContext<"/atmosferas/[arquivo]">) {
  const { arquivo } = await params;
  const match = /^([a-z]+)(-estatica)?\.svg$/.exec(arquivo);
  if (!match || !isAtmosphereId(match[1])) return new Response("Não encontrado", { status: 404 });
  return new Response(renderAtmosphere(match[1], !match[2]), {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
}
