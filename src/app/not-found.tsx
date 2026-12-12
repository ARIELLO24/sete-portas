import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="conteudo" className="atmosphere mx-auto flex w-full flex-1 flex-col items-center justify-center px-5 py-24 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-faint">Erro 404</p>
      <h1 className="mt-4 font-serif text-4xl">Este caminho não existe.</h1>
      <p className="mt-3 max-w-md text-muted">Talvez a página tenha mudado de lugar, ou o link esteja incompleto.</p>
      <Link href="/" className={buttonClasses("primary", "md", "mt-8")}>
        Voltar ao início
      </Link>
    </main>
  );
}
