import { Divider } from "@/components/invite/ornaments";

/** Halaman pesan sederhana: tautan salah, belum terbit, atau gangguan. */
export function MessagePage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="paper flex min-h-svh items-center justify-center p-5">
      <div className="card-frame w-full max-w-lg bg-white/70 px-8 py-16 text-center">
        <h1 className="font-heading text-4xl leading-tight font-semibold text-balance">{title}</h1>
        <Divider className="my-7" />
        <div className="space-y-6 text-lg leading-relaxed text-pretty">{children}</div>
      </div>
    </main>
  );
}
