"use client";

import Link from "next/link";
import { useEffect } from "react";

/** A raiz não tem conteúdo: manda para /pt/ no navegador (export estático não tem redirect de servidor). */
export default function RootRedirect() {
  useEffect(() => {
    window.location.replace("/pt/");
  }, []);

  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <meta httpEquiv="refresh" content="0; url=/pt/" />
      <p className="text-muted">
        Redirecionando… <Link href="/pt/">Abrir em português</Link> · <Link href="/en/">Open in English</Link>
      </p>
    </main>
  );
}
