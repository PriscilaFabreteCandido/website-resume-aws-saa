import "server-only";
import { compileMDX } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypeGlossary from "@/lib/rehype-glossary";
import rehypeMarks from "@/lib/rehype-marks";
import { getMdxComponents } from "@/components/mdx";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/types/content";

/**
 * Compila o corpo do MDX no build. Expressões JavaScript ({...}) ficam
 * bloqueadas (padrão do next-mdx-remote v6): o conteúdo é só texto,
 * componentes com atributos de texto e blocos de código.
 */
export async function renderMdx(source: string, dict: Dictionary, lang: Locale) {
  const { content } = await compileMDX({
    source,
    components: getMdxComponents(dict, lang),
    options: {
      mdxOptions: {
        remarkPlugins: [remarkGfm],
        rehypePlugins: [rehypeSlug, rehypeMarks, rehypeGlossary],
      },
    },
  });
  return content;
}
