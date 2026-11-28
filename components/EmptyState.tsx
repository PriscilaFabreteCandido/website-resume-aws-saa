import { Mascot, type MascotMood } from "@/components/Mascot";

export function EmptyState({
  title,
  text,
  mood = "sleepy",
  children,
}: {
  title: string;
  text: string;
  mood?: MascotMood;
  children?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col items-center gap-3 rounded-[26px] border-[1.5px] border-dashed border-line px-6 py-12 text-center">
      <Mascot mood={mood} size={170} />
      <h2 className="font-display text-xl font-extrabold">{title}</h2>
      <p className="max-w-[480px] text-[15px] leading-relaxed text-muted">{text}</p>
      {children}
    </section>
  );
}
