import type { Metadata } from "next";
import { MapPin } from "lucide-react";
import { notFound } from "next/navigation";
import { Countdown } from "@/components/invite/countdown";
import { MessagePage } from "@/components/invite/message-page";
import { Opening } from "@/components/invite/opening";
import { Divider, Rosette } from "@/components/invite/ornaments";
import { RsvpForm } from "@/components/invite/rsvp-form";
import { dateParts, formatDate, formatTime, mapsUrl } from "@/lib/format";
import { getInvitation, isAdminPreview } from "@/lib/invitation";

export const dynamic = "force-dynamic";

// Metadata ini tampil di pratinjau WhatsApp: jangan pernah memuat nama tamu.
export async function generateMetadata({ params }: PageProps<"/invite/[token]">): Promise<Metadata> {
  const invitation = await getInvitation((await params).token);
  if (!invitation?.event.is_published) return {};
  const name = invitation.event.celebrant_name;
  const title = `Undangan Ulang Tahun ke-65 ${name}`;
  const description = `Dengan penuh sukacita, kami mengundang Anda untuk hadir dalam perayaan ulang tahun ke-65 ${name}.`;
  return {
    title,
    description,
    openGraph: { title, description, type: "website", locale: "id_ID" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function InvitePage({ params, searchParams }: PageProps<"/invite/[token]">) {
  const { token } = await params;
  const invitation = await getInvitation(token);
  if (!invitation) notFound();

  const { event, guest_name } = invitation;
  const preview = await isAdminPreview(invitation, (await searchParams).preview === "1");
  if (!event.is_published && !preview)
    return (
      <MessagePage title="Undangan sedang disiapkan">
        <p>Mohon maaf, undangan ini belum dapat dibuka. Silakan coba kembali beberapa waktu lagi.</p>
      </MessagePage>
    );

  const date = event.event_date ? dateParts(event.event_date, event.timezone) : null;

  return (
    <Opening
      cover={
        <>
          <p className="text-base font-bold tracking-[0.22em]">UNDANGAN ISTIMEWA</p>
          <div className="relative my-[min(1.5rem,2.5svh)] size-[clamp(7.5rem,28svh,16rem)]">
            <Rosette className="size-full" />
            <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center font-heading text-[clamp(2rem,7.5svh,4.25rem)] font-medium lining-nums">
              65
            </span>
          </div>
          <h1 className="font-heading text-2xl leading-tight font-medium text-balance lining-nums min-[375px]:text-3xl sm:text-4xl">
            {event.event_name}
          </h1>
          <p className="mt-2 max-w-2xl font-heading text-4xl leading-[1.05] font-semibold text-balance break-words min-[375px]:text-5xl sm:text-6xl">
            {event.celebrant_name}
          </p>
          <p className="mt-[min(1.25rem,2svh)] max-w-sm text-lg leading-normal text-pretty">
            Dengan hangat, kami menantikan Bapak/Ibu di hari yang penuh syukur ini.
          </p>
        </>
      }
    >
      {preview && (
        <p className="bg-sand px-4 py-3 text-center text-base">
          Pratinjau admin{event.is_published ? "" : ": undangan belum diterbitkan"}. Konfirmasi tidak akan dikirim.
        </p>
      )}
      <main className="paper text-center">
        <section className="mx-auto max-w-2xl px-6 pt-20 pb-16 sm:pt-28">
          <p className="text-xl">Yth. Bapak/Ibu</p>
          <h2
            className={`mt-3 font-heading leading-[1.1] font-semibold text-balance break-words ${
              guest_name.length > 45 ? "text-3xl sm:text-4xl" : "text-4xl min-[375px]:text-5xl sm:text-6xl"
            }`}
          >
            {guest_name}
          </h2>
          <Divider className="my-8" />
          <p className="text-xl leading-relaxed text-pretty">
            Dengan penuh sukacita, kami mengundang Bapak/Ibu untuk hadir dalam perayaan ulang tahun ke-65.
          </p>
          <p className="mt-8 text-xl leading-relaxed font-bold">
            {formatDate(event.event_date, event.timezone)}
            <br />
            Pukul {formatTime(event)}
          </p>
          <a
            href="#konfirmasi"
            className="mt-8 inline-flex min-h-14 items-center rounded-full bg-charcoal px-8 text-lg font-bold text-white outline-offset-4 transition-colors hover:bg-black focus-visible:outline-2 focus-visible:outline-gold"
          >
            {invitation.rsvp ? "Lihat Konfirmasi Anda" : "Konfirmasi Kehadiran"}
          </a>
        </section>

        <section className="mx-auto max-w-2xl px-6 pb-24">
          <p className="font-heading text-2xl leading-relaxed font-medium text-pretty whitespace-pre-line lining-nums sm:text-3xl sm:leading-relaxed">
            {event.invitation_message}
          </p>
        </section>

        <section className="relative overflow-hidden bg-charcoal px-6 py-24 text-white">
          <Rosette className="absolute top-1/2 left-1/2 size-[52rem] max-w-none -translate-1/2 opacity-[0.08]" />
          <div className="relative mx-auto max-w-2xl">
            <h2 className="font-heading text-3xl font-medium text-balance lining-nums sm:text-4xl">{event.event_name}</h2>
            <Divider className="my-9" />
            {date ? (
              <p className="font-heading font-medium lining-nums">
                <span className="block text-3xl">{date.weekday}</span>
                <span className="block text-[8rem] leading-none text-gold sm:text-[10rem]">{date.day}</span>
                <span className="block text-3xl">
                  {date.month} {date.year}
                </span>
              </p>
            ) : (
              <p className="font-heading text-3xl">[TANGGAL ACARA]</p>
            )}
            <p className="mt-6 text-xl font-bold">Pukul {formatTime(event)}</p>
            <div className="mt-10">
              <p className="font-heading text-3xl leading-tight font-semibold text-balance">{event.venue_name}</p>
              <p className="mx-auto mt-3 max-w-md text-lg leading-relaxed text-pretty whitespace-pre-line text-white/85">
                {event.venue_address}
              </p>
            </div>
            <a
              href={mapsUrl(event)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex min-h-14 items-center gap-2.5 rounded-full bg-gold px-9 text-lg font-bold text-charcoal outline-offset-4 transition-colors hover:bg-[#d6bb87] focus-visible:outline-2 focus-visible:outline-white"
            >
              <MapPin aria-hidden="true" className="size-5" />
              Lihat Lokasi
            </a>
            {event.event_date && <Countdown target={event.event_date} />}
          </div>
        </section>

        <section id="konfirmasi" className="mx-auto max-w-2xl scroll-mt-2 px-4 py-20">
          <div className="card-frame bg-white px-6 py-14 text-left sm:px-14">
            <RsvpForm
              token={token}
              guestName={guest_name}
              max={invitation.max_attendees}
              initial={invitation.rsvp}
              preview={preview}
            />
          </div>
        </section>

        <footer className="px-6 pb-16">
          <Divider className="mb-6" />
          <p className="font-heading text-2xl font-medium text-balance">{event.celebrant_name}</p>
        </footer>
      </main>
    </Opening>
  );
}
