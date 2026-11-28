import type { Metadata } from "next";
import { JetBrains_Mono, Nunito, Nunito_Sans } from "next/font/google";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });
const nunitoSans = Nunito_Sans({ variable: "--font-nunito-sans", subsets: ["latin"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Revisão SAA", template: "%s · Revisão SAA" },
  description: "Ferramenta pessoal de revisão para a AWS SAA-C03.",
};

/**
 * Roda antes da pintura: aplica o tema salvo (ou o do sistema) e o idioma
 * da URL, para não piscar o tema claro nem anunciar o idioma errado.
 */
const bootScript = `(function(){try{var s=localStorage.getItem('saa-review:theme');var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d)document.documentElement.classList.add('dark');}catch(e){}var l=location.pathname.split('/')[1];document.documentElement.lang=l==='en'?'en':'pt-BR';})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${nunito.variable} ${nunitoSans.variable} ${jetbrains.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
