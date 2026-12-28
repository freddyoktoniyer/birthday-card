"use client";

import { useState, useTransition } from "react";
import { saveSettings } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { TIMEZONES, toDateInput } from "@/lib/format";
import type { ActionResult, EventSettings } from "@/lib/types";

function Field({ id, label, hint, className = "", children }: {
  id: string; label: string; hint?: string; className?: string; children: React.ReactNode;
}) {
  return (
    <div className={`grid content-start gap-2 ${className}`}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function SettingsForm({ settings: s }: { settings: EventSettings }) {
  const [published, setPublished] = useState(s.is_published);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  // onSubmit (bukan <form action>) agar isian tidak direset ketika validasi gagal.
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = { ...Object.fromEntries(new FormData(e.currentTarget)), is_published: published };
    setResult(null);
    startTransition(async () => {
      try {
        setResult(await saveSettings(values));
      } catch {
        setResult({ ok: false, error: "Tidak dapat terhubung ke server. Silakan coba lagi." });
      }
    });
  }

  return (
    <form onSubmit={submit} onChange={() => setResult(null)} className="max-w-3xl">
      <h1 className="font-heading text-4xl font-semibold">Pengaturan Acara</h1>
      <p className="mt-1 text-muted-foreground">Perubahan langsung tampil di semua undangan.</p>

      <div className="mt-8 grid gap-6 rounded-lg border bg-white p-6 sm:grid-cols-6">
        <Field id="celebrant_name" label="Nama yang berulang tahun" className="sm:col-span-3">
          <Input id="celebrant_name" name="celebrant_name" required maxLength={120} defaultValue={s.celebrant_name} />
        </Field>
        <Field id="event_name" label="Nama acara" className="sm:col-span-3">
          <Input id="event_name" name="event_name" required maxLength={120} defaultValue={s.event_name} />
        </Field>
        <Field id="date" label="Tanggal" className="sm:col-span-2">
          <Input id="date" name="date" type="date" defaultValue={toDateInput(s.event_date, s.timezone)} />
        </Field>
        <Field id="start_time" label="Jam mulai" className="sm:col-span-1">
          <Input id="start_time" name="start_time" type="time" defaultValue={s.start_time ?? ""} />
        </Field>
        <Field id="end_time" label="Jam selesai" className="sm:col-span-1">
          <Input id="end_time" name="end_time" type="time" defaultValue={s.end_time ?? ""} />
        </Field>
        <Field id="timezone" label="Zona waktu" className="sm:col-span-2">
          <select
            id="timezone" name="timezone" defaultValue={s.timezone}
            className="h-11 rounded-lg border border-input bg-white px-3 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {Object.entries(TIMEZONES).map(([tz, { label }]) => <option key={tz} value={tz}>{label}</option>)}
          </select>
        </Field>
        <Field id="venue_name" label="Nama tempat" className="sm:col-span-6">
          <Input id="venue_name" name="venue_name" required maxLength={160} defaultValue={s.venue_name} />
        </Field>
        <Field id="venue_address" label="Alamat lengkap" className="sm:col-span-6">
          <Textarea id="venue_address" name="venue_address" required maxLength={500} defaultValue={s.venue_address} />
        </Field>
        <Field
          id="google_maps_url" label="Tautan Google Maps" className="sm:col-span-6"
          hint="Buka lokasi di Google Maps, tekan Bagikan, lalu tempel tautannya. Bila kosong, peta mencari berdasarkan nama tempat dan alamat."
        >
          <Input id="google_maps_url" name="google_maps_url" type="url" defaultValue={s.google_maps_url ?? ""} placeholder="https://maps.app.goo.gl/…" />
        </Field>
        <Field id="invitation_message" label="Pesan undangan" className="sm:col-span-6">
          <Textarea id="invitation_message" name="invitation_message" required maxLength={2000} rows={6} defaultValue={s.invitation_message} />
        </Field>
        <Field
          id="default_max_attendees" label="Batas orang bawaan" className="sm:col-span-6"
          hint="Dipakai saat menambah tamu baru. Tamu yang sudah ada tidak berubah."
        >
          <Input
            id="default_max_attendees" name="default_max_attendees" type="number" min={1} max={20} required
            defaultValue={s.default_max_attendees} className="max-w-28"
          />
        </Field>
        <div className="flex items-start gap-4 border-t pt-6 sm:col-span-6">
          <Switch
            id="is_published" checked={published} className="mt-1"
            onCheckedChange={(on) => { setPublished(on); setResult(null); }}
          />
          <div>
            <Label htmlFor="is_published">Terbitkan undangan</Label>
            <p className="mt-1 text-sm text-muted-foreground">
              Selama belum diterbitkan, tamu melihat pesan bahwa undangan sedang disiapkan.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : "Simpan Pengaturan"}</Button>
        <p role="status" className={result && !result.ok ? "text-destructive" : ""}>
          {result && (result.ok ? "Pengaturan tersimpan." : result.error)}
        </p>
      </div>
    </form>
  );
}
