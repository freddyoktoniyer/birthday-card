"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 1000);
  return () => clearInterval(id);
}
const now = () => Math.floor(Date.now() / 1000);

/** Hitung mundur ke titik waktu absolut, sehingga benar di zona waktu mana pun. */
export function Countdown({ target }: { target: string }) {
  const current = useSyncExternalStore(subscribe, now, () => null);
  const left = current === null ? null : Math.floor(Date.parse(target) / 1000) - current;
  if (left !== null && left <= 0) return null;

  const units = [
    ["Hari", left === null ? null : Math.floor(left / 86400)],
    ["Jam", left === null ? null : Math.floor(left / 3600) % 24],
    ["Menit", left === null ? null : Math.floor(left / 60) % 60],
    ["Detik", left === null ? null : left % 60],
  ] as const;

  return (
    <div role="timer" aria-label="Hitung mundur menuju acara" className="mt-14">
      <p className="text-lg text-white/80">Menuju hari bahagia</p>
      <dl className="mx-auto mt-4 grid max-w-sm grid-cols-4 divide-x divide-white/15">
        {units.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-base text-white/80">{label}</dt>
            <dd className="font-heading text-4xl font-medium tabular-nums lining-nums">{value ?? "–"}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
