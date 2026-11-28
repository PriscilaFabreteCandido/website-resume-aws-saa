import Link from "next/link";
import { Mascot } from "@/components/Mascot";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div className="flex flex-col items-center gap-3">
        <Mascot mood="curious" size={200} />
        <h1 className="font-display text-2xl font-extrabold">Página não encontrada · Page not found</h1>
        <p className="text-muted">Esse endereço não existe por aqui.</p>
        <p className="flex gap-4">
          <Link href="/pt/">Voltar ao início</Link>
          <Link href="/en/">Back to home</Link>
        </p>
      </div>
    </main>
  );
}
