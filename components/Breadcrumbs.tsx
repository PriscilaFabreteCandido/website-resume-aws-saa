import Link from "next/link";

export function Breadcrumbs({ label, items }: { label: string; items: { name: string; href?: string }[] }) {
  return (
    <nav aria-label={label} className="text-sm text-muted">
      <ol className="flex flex-wrap gap-2">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden>›</span>}
            {it.href ? (
              <Link href={it.href} className="text-muted no-underline hover:text-ink">
                {it.name}
              </Link>
            ) : i === items.length - 1 ? (
              <span aria-current="page" className="font-bold text-ink">
                {it.name}
              </span>
            ) : (
              // item intermediário sem página própria (ex.: o tópico "IAM")
              <span>{it.name}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
