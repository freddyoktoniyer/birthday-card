import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/admin/status-badge";
import { fetchGuests, fetchSettings, fetchStats } from "@/lib/admin-data";
import { formatDate, formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Ringkasan" };

export default async function DashboardPage() {
  const [stats, settings, guests] = await Promise.all([fetchStats(), fetchSettings(), fetchGuests()]);
  const cards = [
    ["Total Undangan", stats.total_invitations],
    ["Undangan Hadir", stats.confirmed],
    ["Undangan Tidak Hadir", stats.declined],
  ] as const;
  const recent = guests
    .flatMap((g) => (g.rsvps ? [{ ...g, rsvp: g.rsvps }] : []))
    .sort((a, b) => b.rsvp.updated_at.localeCompare(a.rsvp.updated_at))
    .slice(0, 6);

  return (
    <>
      <h1 className="font-heading text-4xl font-semibold">Ringkasan</h1>
      <p className="mt-1 text-muted-foreground lining-nums">
        {settings.event_name}, {formatDate(settings.event_date, settings.timezone)}
      </p>

      {!settings.is_published && (
        <p className="mt-6 rounded-lg border border-gold bg-white px-5 py-4">
          Undangan belum diterbitkan, jadi tamu belum bisa membukanya.{" "}
          <Link href="/admin/settings" className="font-bold underline underline-offset-4">Lengkapi pengaturan acara</Link>
        </p>
      )}

      <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse justify-end rounded-lg border bg-white p-6">
            <dd className="mt-2 text-4xl font-bold tabular-nums">{value}</dd>
            <dt className="text-muted-foreground">{label}</dt>
          </div>
        ))}
        <div className="rounded-lg bg-charcoal p-6 text-white">
          <dt>Perkiraan Total Hadir</dt>
          <dd className="mt-2 text-4xl font-bold tabular-nums">
            {stats.expected_attendees} <span className="text-xl font-normal">orang</span>
          </dd>
        </div>
      </dl>
      <p className="mt-4 text-muted-foreground">
        {stats.total_invitations - stats.confirmed - stats.declined} undangan belum memberi konfirmasi.
      </p>

      <h2 className="mt-12 font-heading text-3xl font-semibold">Konfirmasi terbaru</h2>
      {recent.length === 0 ? (
        <p className="mt-4 text-muted-foreground">
          Belum ada konfirmasi. Tambahkan tamu lalu bagikan undangan lewat WhatsApp di halaman{" "}
          <Link href="/admin/guests" className="underline underline-offset-4">Tamu</Link>.
        </p>
      ) : (
        <ul className="mt-4 divide-y rounded-lg border bg-white">
          {recent.map((g) => (
            <li key={g.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
              <span className="min-w-0 flex-1 basis-48 font-bold break-words">{g.guest_name}</span>
              {g.rsvp.attendee_count && <span>{g.rsvp.attendee_count} orang</span>}
              <StatusBadge status={g.rsvp.attendance_status} />
              <time className="text-sm text-muted-foreground" dateTime={g.rsvp.updated_at}>
                {formatDateTime(g.rsvp.updated_at, settings.timezone)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
