"use client";

import { Check, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { submitRsvp } from "@/app/invite/[token]/actions";
import { Divider } from "@/components/invite/ornaments";
import type { Rsvp, RsvpStatus } from "@/lib/types";

const CHOICES: { value: RsvpStatus; label: string }[] = [
  { value: "attending", label: "Ya, Saya Akan Hadir" },
  { value: "not_attending", label: "Maaf, Saya Tidak Dapat Hadir" },
];

const option =
  "flex cursor-pointer items-center rounded-lg border-2 bg-white font-bold transition-colors " +
  "border-line hover:border-gold has-checked:border-charcoal has-checked:bg-charcoal has-checked:text-white " +
  "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold";

export function RsvpForm({
  token, guestName, max, initial, preview,
}: {
  token: string;
  guestName: string;
  max: number;
  initial: Rsvp | null;
  preview: boolean;
}) {
  const [saved, setSaved] = useState(initial);
  const [editing, setEditing] = useState(initial === null);
  const [status, setStatus] = useState<RsvpStatus | null>(initial?.status ?? null);
  const [count, setCount] = useState<number | null>(initial?.count ?? null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const result = useRef<HTMLDivElement>(null);
  const justSaved = useRef(false);

  useEffect(() => {
    if (!editing && justSaved.current) {
      justSaved.current = false;
      result.current?.focus({ preventScroll: true });
      result.current?.scrollIntoView({ block: "center" });
    }
  }, [editing]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!status) return setError("Mohon pilih apakah Bapak/Ibu akan hadir.");
    if (status === "attending" && !count) return setError("Mohon pilih berapa orang yang akan hadir.");
    if (preview) return setError("Ini hanya pratinjau admin. Konfirmasi tidak dikirim.");
    setError(null);
    const answer: Rsvp = { status, count: status === "attending" ? count : null };
    startTransition(async () => {
      try {
        const res = await submitRsvp({ token, ...answer });
        if (!res.ok) return setError(res.error);
        justSaved.current = true;
        setSaved(answer);
        setEditing(false);
      } catch {
        setError("Koneksi internet terputus. Silakan periksa jaringan lalu coba lagi.");
      }
    });
  }

  if (!editing && saved) {
    const attending = saved.status === "attending";
    return (
      <div ref={result} tabIndex={-1} role="status" className="text-center outline-none">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full border border-gold">
          <Check aria-hidden="true" className="size-8" strokeWidth={1.5} />
        </span>
        <h2 className="mt-5 font-heading text-5xl font-semibold">Terima Kasih!</h2>
        <Divider className="my-6" />
        <div className="space-y-4 text-lg leading-relaxed text-pretty">
          {attending ? (
            <>
              <p>Konfirmasi kehadiran Bapak/Ibu telah kami terima.</p>
              <p>Kami menantikan kehadiran Bapak/Ibu dalam perayaan istimewa ini.</p>
              <p className="rounded-lg bg-sand px-5 py-4 text-xl font-bold">
                Jumlah yang hadir: {saved.count} orang
              </p>
            </>
          ) : (
            <>
              <p>Terima kasih telah memberikan konfirmasi.</p>
              <p>Kami akan tetap mengenang Bapak/Ibu dalam kebahagiaan perayaan ini.</p>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="mt-8 min-h-13 rounded-full border-2 border-charcoal px-8 text-lg font-bold outline-offset-4 transition-colors hover:bg-sand focus-visible:outline-2 focus-visible:outline-gold"
        >
          Ubah Jawaban
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="text-center">
        <h2 className="font-heading text-4xl font-semibold sm:text-5xl">Konfirmasi Kehadiran</h2>
        <Divider className="my-6" />
        <p className="text-lg leading-relaxed text-pretty">
          Merupakan suatu kebahagiaan bagi kami apabila Bapak/Ibu dapat hadir dalam perayaan ini.
        </p>
        <p className="mt-4 text-lg font-bold text-balance break-words">{guestName}</p>
      </div>

      <fieldset className="mt-9" disabled={pending}>
        <legend className="mb-4 w-full text-center text-xl font-bold">Apakah Bapak/Ibu akan hadir?</legend>
        <div className="grid gap-3">
          {CHOICES.map((c) => (
            <label key={c.value} className={`${option} min-h-18 justify-center px-5 text-center text-lg`}>
              <input
                type="radio"
                name="status"
                value={c.value}
                checked={status === c.value}
                onChange={() => {
                  setStatus(c.value);
                  setError(null);
                }}
                className="sr-only"
              />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>

      {status === "attending" && (
        <fieldset className="mt-9 duration-300 animate-in fade-in motion-reduce:animate-none" disabled={pending}>
          <legend className="mb-4 w-full text-center text-xl font-bold">Berapa orang yang akan hadir?</legend>
          <div className="flex flex-wrap justify-center gap-3">
            {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
              <label
                key={n}
                className={`${option} min-h-16 w-[calc((100%-1.5rem)/3)] justify-center text-lg whitespace-nowrap`}
              >
                <input
                  type="radio"
                  name="count"
                  value={n}
                  checked={count === n}
                  onChange={() => {
                    setCount(n);
                    setError(null);
                  }}
                  className="sr-only"
                />
                {n} Orang
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {error && (
        <p role="alert" className="mt-7 rounded-lg border border-destructive/40 bg-destructive/5 px-5 py-4 text-center text-lg text-destructive">
          {error}
        </p>
      )}

      {status && (
        <button
          type="submit"
          disabled={pending}
          className="mt-8 flex min-h-15 w-full items-center justify-center gap-3 rounded-full bg-charcoal px-8 text-lg font-bold text-white outline-offset-4 transition-colors hover:bg-black focus-visible:outline-2 focus-visible:outline-gold disabled:opacity-70"
        >
          {pending && <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />}
          {pending ? "Mengirim…" : status === "attending" ? "Konfirmasi Kehadiran" : "Kirim Konfirmasi"}
        </button>
      )}
    </form>
  );
}
