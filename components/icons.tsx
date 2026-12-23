import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 20, ...rest }: IconProps): SVGProps<SVGSVGElement> {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    ...rest,
  };
}

export const SearchIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);
export const MoonIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </svg>
);
export const SunIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
export const MenuIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);
export const CloseIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);
export const BookIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6.5a2.5 2.5 0 0 0 0 5H19" />
  </svg>
);
export const RetryIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);
export const ChevronLeft = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="m15 18-6-6 6-6" />
  </svg>
);
export const ChevronRight = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="m9 18 6-6-6-6" />
  </svg>
);
export const CheckIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M20 6 9 17l-5-5" />
  </svg>
);
export const ClockIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
/** Bloco de notas: atalho para os flashcards. */
export const NoteIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M15 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <path d="M15 3v5h5M8 13h8M8 17h5" />
  </svg>
);
/** Prancheta com itens marcados: atalho para os simulados. */
export const ExamIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M9 4H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2" />
    <rect x="9" y="2.5" width="6" height="3.5" rx="1" />
    <path d="m8.5 13.5 2.5 2.5 4.5-5" />
  </svg>
);
export const DotsIcon = (p: IconProps) => (
  <svg {...base(p)} fill="currentColor" stroke="none">
    <circle cx="5" cy="12" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="19" cy="12" r="2" />
  </svg>
);
export const FilterIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 6h16M7 12h10M10 18h4" />
  </svg>
);
export const GlobeIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
  </svg>
);

/** Ícone pastel de cada grupo/trilha, em traço azul-marinho como nas ilustrações. */
export function TopicIcon({ slug, size = 28 }: { slug: string; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    stroke: "#1E3A5F",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (slug) {
    case "security":
    case "seguranca":
      return (
        <svg {...common} fill="#FFFFFF">
          <path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z" />
          <path d="m9 12 2 2 4-4" fill="none" />
        </svg>
      );
    case "resilience":
      return (
        <svg {...common} fill="none">
          <circle cx="12" cy="12" r="9" fill="#FFFFFF" />
          <circle cx="12" cy="12" r="4" />
          <path d="M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6" />
        </svg>
      );
    case "performance":
      return (
        <svg {...common} fill="#FFFFFF">
          <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
        </svg>
      );
    case "cost":
      return (
        <svg {...common} fill="none">
          <ellipse cx="12" cy="7" rx="7" ry="3" fill="#FFFFFF" />
          <path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5" />
        </svg>
      );
    case "fundamentos":
    case "redes":
      return (
        <svg {...common} fill="#FFFFFF">
          <path d="m12 3 9 5-9 5-9-5z" />
          <path d="m3 13 9 5 9-5" fill="none" />
        </svg>
      );
    case "boas-praticas":
    case "well-architected":
      return (
        <svg {...common} fill="#FFFFFF">
          <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" />
        </svg>
      );
    case "saa":
      return (
        <svg {...common} fill="none">
          <circle cx="12" cy="9" r="6" fill="#FFFFFF" />
          <path d="m9 14.5-1.5 7 4.5-2.5 4.5 2.5-1.5-7" />
          <path d="m9.8 9 1.6 1.6 3-3" />
        </svg>
      );
    // Serviços da SAA-C03
    case "iam":
      return (
        <svg {...common} fill="none">
          <circle cx="8" cy="12" r="4.5" fill="#FFFFFF" />
          <path d="M12.5 12H21M18 12v3M21 12v2.5" />
        </svg>
      );
    case "vpc":
      return (
        <svg {...common} fill="none">
          <rect x="3" y="4" width="18" height="16" rx="3" fill="#FFFFFF" />
          <circle cx="8" cy="10" r="1.6" />
          <circle cx="16" cy="10" r="1.6" />
          <circle cx="12" cy="15.5" r="1.6" />
          <path d="M9.4 10.8 11 14.2M14.6 10.8 13 14.2M9.6 10h4.8" />
        </svg>
      );
    case "ec2":
      return (
        <svg {...common} fill="none">
          <rect x="6" y="6" width="12" height="12" rx="2" fill="#FFFFFF" />
          <rect x="9.5" y="9.5" width="5" height="5" rx="1" />
          <path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" />
        </svg>
      );
    case "ebs":
      return (
        <svg {...common} fill="none">
          <rect x="4" y="5" width="16" height="14" rx="3" fill="#FFFFFF" />
          <circle cx="12" cy="12" r="3.2" />
          <path d="M16.5 8.5h.01" />
        </svg>
      );
    case "efs":
      return (
        <svg {...common} fill="none">
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="#FFFFFF" />
          <path d="M8 13h8M8 16h5" />
        </svg>
      );
    case "lambda":
      return (
        <svg {...common} fill="none">
          <rect x="4" y="4" width="16" height="16" rx="4" fill="#FFFFFF" />
          <path d="M8.5 8h2l4.5 9M12.6 12.4 9.5 17" />
        </svg>
      );
    case "sns":
      return (
        <svg {...common} fill="none">
          <path d="M4 10v4h3l6 4V6l-6 4z" fill="#FFFFFF" />
          <path d="M16.5 9.5a3.5 3.5 0 0 1 0 5M18.5 7a7 7 0 0 1 0 10" />
        </svg>
      );
    case "service-quotas":
      return (
        <svg {...common} fill="none">
          <path d="M4 16a8 8 0 1 1 16 0z" fill="#FFFFFF" />
          <path d="m12 16 3.5-5" />
          <path d="M4 16h16" />
        </svg>
      );
    case "datasync":
      return (
        <svg {...common} fill="none">
          <rect x="3" y="4" width="18" height="16" rx="4" fill="#FFFFFF" />
          <path d="M7.5 10h9l-2.5-2.5M16.5 14h-9l2.5 2.5" />
        </svg>
      );
    case "athena":
      return (
        <svg {...common} fill="none">
          <circle cx="10.5" cy="10.5" r="6.5" fill="#FFFFFF" />
          <path d="m15.5 15.5 5 5M8 10.5h5M8 13h3" />
        </svg>
      );
    case "glue":
      return (
        <svg {...common} fill="none">
          <rect x="3" y="4" width="7" height="7" rx="2" fill="#FFFFFF" />
          <rect x="14" y="13" width="7" height="7" rx="2" fill="#FFFFFF" />
          <path d="M10 7.5h4a2 2 0 0 1 2 2V13" />
        </svg>
      );
    case "s3":
      return (
        <svg {...common} fill="none">
          <path d="M4 6.5 6 19c.2 1.2 2.8 2 6 2s5.8-.8 6-2l2-12.5" fill="#FFFFFF" />
          <ellipse cx="12" cy="6.5" rx="8" ry="3" fill="#FFFFFF" />
        </svg>
      );
    default:
      return (
        <svg {...common} fill="#FFFFFF">
          <path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6.5a2.5 2.5 0 0 0 0 5H19" />
        </svg>
      );
  }
}

export function CloudLogo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#FFFFFF" stroke="#1E3A5F" strokeWidth={1.8} strokeLinejoin="round" aria-hidden>
      <path d="M7 18a4 4 0 0 1-.6-8 5.5 5.5 0 0 1 10.6-1.5A4.5 4.5 0 0 1 17.5 18z" />
    </svg>
  );
}
