"use client";

import { ArrowDown, ArrowUp, Download } from "lucide-react";
import { useState } from "react";
import { CopyButton } from "@/components/admin/copy-button";
import { STATUS_LABEL, StatusBadge, type StatusKey } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toCsv } from "@/lib/csv";
import { formatDateTime, inviteUrl } from "@/lib/format";
import type { GuestRow } from "@/lib/types";

const statusOf = (g: GuestRow): StatusKey => g.rsvps?.attendance_status ?? "pending";

export function RsvpTable({ guests, site, timezone }: { guests: GuestRow[]; site: string; timezone: string }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<StatusKey | "all">("all");
  const [newestFirst, setNewestFirst] = useState(true);
  const [detail, setDetail] = useState<GuestRow | null>(null);

  const q = query.trim().toLowerCase();
  const rows = guests
    .filter((g) => (filter === "all" || statusOf(g) === filter) && g.guest_name.toLowerCase().includes(q))
    .sort((a, b) => {
      // Yang belum konfirmasi selalu di bawah, apa pun arah urutannya.
      if (!a.rsvps || !b.rsvps) return Number(!a.rsvps) - Number(!b.rsvps);
      const order = a.rsvps.submitted_at.localeCompare(b.rsvps.submitted_at);
      return newestFirst ? -order : order;
    });
  const total = rows.reduce((sum, g) => sum + (g.rsvps?.attendee_count ?? 0), 0);
  const date = (iso?: string) => (iso ? formatDateTime(iso, timezone) : "-");

  function exportCsv() {
    const csv = toCsv([
      ["Nama Tamu", "Grup", "Status", "Jumlah Hadir", "Batas", "Tanggal Konfirmasi", "Terakhir Diubah", "Tautan Undangan"],
      ...rows.map((g) => [
        g.guest_name, g.guest_group, STATUS_LABEL[statusOf(g)], g.rsvps?.attendee_count ?? null, g.max_attendees,
        g.rsvps ? date(g.rsvps.submitted_at) : null, g.rsvps ? date(g.rsvps.updated_at) : null,
        inviteUrl(site, g.invitation_token),
      ]),
    ]);
    const href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href, download: "konfirmasi-kehadiran.csv" });
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-4xl font-semibold">Konfirmasi</h1>
        <Button variant="outline" onClick={exportCsv} disabled={!rows.length}>
          <Download aria-hidden="true" /> Unduh CSV
        </Button>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Input
          type="search" aria-label="Cari nama tamu" placeholder="Cari nama tamu"
          value={query} onChange={(e) => setQuery(e.target.value)} className="max-w-md flex-1 basis-60"
        />
        <select
          aria-label="Saring status"
          value={filter}
          onChange={(e) => setFilter(e.target.value as StatusKey | "all")}
          className="h-11 rounded-lg border border-input bg-white px-3 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="all">Semua status</option>
          {Object.entries(STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <p className="mt-4 text-muted-foreground">{rows.length} undangan ditampilkan, {total} orang hadir.</p>

      {rows.length === 0 ? (
        <p className="mt-8 text-muted-foreground">Tidak ada data yang cocok.</p>
      ) : (
        <div className="mt-4 rounded-lg border bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Tamu</TableHead>
                <TableHead>Grup</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Jumlah</TableHead>
                <TableHead>Batas</TableHead>
                <TableHead aria-sort={newestFirst ? "descending" : "ascending"}>
                  <button type="button" className="inline-flex items-center gap-1.5 py-2" onClick={() => setNewestFirst(!newestFirst)}>
                    Tanggal Konfirmasi
                    {newestFirst ? <ArrowDown aria-hidden="true" className="size-4" /> : <ArrowUp aria-hidden="true" className="size-4" />}
                  </button>
                </TableHead>
                <TableHead>Tautan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((g) => (
                <TableRow key={g.id}>
                  <TableCell className="min-w-52 whitespace-normal">
                    <button
                      type="button" onClick={() => setDetail(g)}
                      className="text-left font-bold break-words underline decoration-gold underline-offset-4"
                    >
                      {g.guest_name}
                    </button>
                  </TableCell>
                  <TableCell>{g.guest_group ?? "-"}</TableCell>
                  <TableCell><StatusBadge status={statusOf(g)} /></TableCell>
                  <TableCell className="tabular-nums">{g.rsvps?.attendee_count ?? "-"}</TableCell>
                  <TableCell className="tabular-nums">{g.max_attendees}</TableCell>
                  <TableCell>{date(g.rsvps?.submitted_at)}</TableCell>
                  <TableCell>
                    <CopyButton value={inviteUrl(site, g.invitation_token)} label={`Salin tautan undangan ${g.guest_name}`} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent>
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle className="pr-8 break-words">{detail.guest_name}</DialogTitle>
                <DialogDescription className="text-base">{detail.guest_group ?? "Tanpa grup"}</DialogDescription>
              </DialogHeader>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3">
                <dt className="text-muted-foreground">Status</dt>
                <dd><StatusBadge status={statusOf(detail)} /></dd>
                <dt className="text-muted-foreground">Jumlah hadir</dt>
                <dd>{detail.rsvps?.attendee_count ?? "-"} dari maksimal {detail.max_attendees}</dd>
                <dt className="text-muted-foreground">Dikirim</dt>
                <dd>{date(detail.rsvps?.submitted_at)}</dd>
                <dt className="text-muted-foreground">Terakhir diubah</dt>
                <dd>{date(detail.rsvps?.updated_at)}</dd>
                <dt className="text-muted-foreground">Undangan</dt>
                <dd>{detail.is_active ? "Aktif" : "Nonaktif"}</dd>
                <dt className="text-muted-foreground">Tautan</dt>
                <dd className="break-all">{inviteUrl(site, detail.invitation_token)}</dd>
              </dl>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
