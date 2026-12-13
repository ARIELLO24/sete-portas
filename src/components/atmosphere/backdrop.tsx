/**
 * Atmosfera ilustrada de um universo. O desenho é um SVG estático servido
 * em /atmosferas (ver src/lib/atmospheres.ts): fora da árvore do React,
 * em cache entre páginas e com variante sem animação para quem prefere
 * movimento reduzido.
 */
export function Backdrop({
  scenarioId,
  className = "",
  priority = false,
}: {
  scenarioId: string;
  className?: string;
  /** Carregar já (ex.: primeira imagem do hero). Padrão: preguiçoso. */
  priority?: boolean;
}) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden bg-surface ${className}`} aria-hidden="true">
      <picture>
        <source media="(prefers-reduced-motion: reduce)" srcSet={`/atmosferas/${scenarioId}-estatica.svg`} />
        <img
          src={`/atmosferas/${scenarioId}.svg`}
          alt=""
          decoding="async"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          className="absolute inset-0 h-full w-full object-cover"
          draggable={false}
        />
      </picture>
      {scenarioId === "clara" && <div className="sf-rain absolute inset-0" />}
    </div>
  );
}
