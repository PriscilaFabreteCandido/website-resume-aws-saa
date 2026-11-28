import Image from "next/image";

/**
 * Avatar 3D do rodapé (gerado no Figma: arquivo "Revisão SAA — ilustrações").
 * Animação em CSS (globals.css): a moldura flutua; dentro dela a menina inclina a
 * cabeça, se esconde atrás do parapeito e volta com um pulinho (esconde-esconde).
 * Um coração sobe e uma estrelinha pisca. Quem pede menos movimento vê o avatar parado.
 */
export function Girl({ size = 64 }: { size?: number }) {
  return (
    <span aria-hidden className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      <span className="girl-float block size-full overflow-hidden rounded-full shadow-[0_6px_16px_rgba(140,118,224,0.35)] ring-2 ring-[#e5ddfb]">
        <Image src="/img/menina.jpg" alt="" width={size} height={size} className="girl-peek size-full object-cover" />
      </span>
      <svg className="girl-heart absolute -right-2 -top-1" width="18" height="18" viewBox="0 0 24 24" aria-hidden>
        <path
          d="M12 21s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 8a4.3 4.3 0 0 1 7.5 3c0 5.6-7.5 10-7.5 10z"
          fill="#FF8FA0"
          stroke="#1E3A5F"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
      <svg className="girl-sparkle absolute -left-2 top-1" width="14" height="14" viewBox="0 0 24 24" aria-hidden>
        <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" fill="#FFD66B" stroke="#1E3A5F" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
