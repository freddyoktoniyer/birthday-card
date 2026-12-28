"use client";

import { Eye, MessageCircle, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { deleteGuest, regenerateToken, saveGuest, setGuestActive } from "@/app/admin/actions";
import { CopyButton } from "@/components/admin/copy-button";
import { StatusBadge } from "@/components/admin/status-badge";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { inviteUrl, whatsappUrl } from "@/lib/format";
import type { ActionResult, GuestRow } from "@/lib/types";

type Confirm = { kind: "delete" | "token"; guest: GuestRow };

export function GuestManager({
  guests, site, celebrant, defaultMax, published,
}: {
  guests: GuestRow[];
  site: string;
  celebrant: string;
  defaultMax: number;
  published: boolean;
}) {
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<{ guest: GuestRow | null } | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const q = query.trim().toLowerCase();
  const shown = guests.filter((g) => `${g.guest_name} ${g.guest_group ?? ""}`.toLowerCase().includes(q));

  function run(action: () => Promise<ActionResult>, onDone?: () => void) {
    setError(null);
    startTransition(async () => {
      try {
        const res = await action();
        if (res.ok) onDone?.();
        else setError(res.error);
      } catch {
        setError("Tidak dapat terhubung ke server. Silakan coba lagi.");
      }
    });
  }

  function openForm(guest: GuestRow | null) {
    setError(null);
    setForm({ guest });
  }
  function openConfirm(next: Confirm) {
    setError(null);
    setConfirm(next);
  }

  const alert = error && <p role="alert" className="text-destructive">{error}</p>;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-4xl font-semibold">Tamu</h1>
        <Button onClick={() => openForm(null)}><Plus aria-hidden="true" /> Tambah Tamu</Button>
      </div>
      {!published && (
        <p className="mt-5 rounded-lg border border-gold bg-white px-5 py-4">
          Undangan belum diterbitkan. Terbitkan di Pengaturan sebelum membagikan tautan ke tamu.
        </p>
      )}
      <Input
        type="search"
        aria-label="Cari tamu"
        placeholder="Cari nama atau grup"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="mt-6 max-w-md"
      />
      {!form && !confirm && <div className="mt-4">{alert}</div>}

      {shown.length === 0 ? (
        <p className="mt-10 text-muted-foreground">
          {guests.length ? "Tidak ada tamu yang cocok dengan pencarian." : "Belum ada tamu. Mulai dengan menekan Tambah Tamu."}
        </p>
      ) : (
        <div className="mt-4 rounded-lg border bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Batas</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Aktif</TableHead>
                <TableHead>Bagikan</TableHead>
                <TableHead>Kelola</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((g) => {
                const url = inviteUrl(site, g.invitation_token);
                return (
                  <TableRow key={g.id}>
                    <TableCell className="min-w-52 whitespace-normal">
                      <span className="font-bold break-words">{g.guest_name}</span>
                      {g.guest_group && <span className="block text-sm text-muted-foreground">{g.guest_group}</span>}
                    </TableCell>
                    <TableCell className="tabular-nums">{g.max_attendees}</TableCell>
                    <TableCell><StatusBadge status={g.rsvps?.attendance_status ?? "pending"} /></TableCell>
                    <TableCell>
                      <Switch
                        checked={g.is_active}
                        disabled={pending}
                        aria-label={`Undangan aktif untuk ${g.guest_name}`}
                        onCheckedChange={(on) => run(() => setGuestActive(g.id, on))}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button size="sm" asChild>
                          <a
                            href={whatsappUrl(g.guest_name, celebrant, url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Kirim undangan ${g.guest_name} lewat WhatsApp`}
                          >
                            <MessageCircle aria-hidden="true" /> WhatsApp
                          </a>
                        </Button>
                        <CopyButton value={url} label={`Salin tautan undangan ${g.guest_name}`} />
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex">
                        <Button variant="ghost" size="icon" asChild>
                          <a
                            href={`/invite/${g.invitation_token}?preview=1`}
                            target="_blank"
                            title="Pratinjau"
                            aria-label={`Pratinjau undangan ${g.guest_name}`}
                          >
                            <Eye aria-hidden="true" />
                          </a>
                        </Button>
                        <Button variant="ghost" size="icon" title="Ubah" aria-label={`Ubah ${g.guest_name}`} onClick={() => openForm(g)}>
                          <Pencil aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost" size="icon" title="Buat tautan baru"
                          aria-label={`Buat tautan baru untuk ${g.guest_name}`}
                          onClick={() => openConfirm({ kind: "token", guest: g })}
                        >
                          <RefreshCw aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost" size="icon" title="Hapus" aria-label={`Hapus ${g.guest_name}`}
                          onClick={() => openConfirm({ kind: "delete", guest: g })}
                        >
                          <Trash2 aria-hidden="true" className="text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={form !== null} onOpenChange={(open) => !open && setForm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{form?.guest ? "Ubah Tamu" : "Tambah Tamu"}</DialogTitle>
            <DialogDescription className="text-base">
              Nama tampil di undangan setelah sapaan “Yth. Bapak/Ibu”.
            </DialogDescription>
          </DialogHeader>
          {form && (
            <form
              className="grid gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                const values = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
                run(() => saveGuest(form.guest?.id ?? null, values), () => setForm(null));
              }}
            >
              <div className="grid gap-2">
                <Label htmlFor="guest_name">Nama tamu</Label>
                <Input
                  id="guest_name" name="guest_name" required maxLength={160}
                  defaultValue={form.guest?.guest_name} placeholder="Budi Santoso dan Keluarga"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="guest_group">Grup (opsional, tidak terlihat tamu)</Label>
                <Input
                  id="guest_group" name="guest_group" maxLength={80}
                  defaultValue={form.guest?.guest_group ?? ""} placeholder="Keluarga besar"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="max_attendees">Batas jumlah orang</Label>
                <Input
                  id="max_attendees" name="max_attendees" type="number" min={1} max={20} required
                  defaultValue={form.guest?.max_attendees ?? defaultMax} className="max-w-28"
                />
              </div>
              {alert}
              <Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : "Simpan"}</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          {confirm && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {confirm.kind === "delete" ? "Hapus tamu ini?" : "Buat tautan baru?"}
                </AlertDialogTitle>
                <AlertDialogDescription className="text-base">
                  {confirm.kind === "delete"
                    ? `${confirm.guest.guest_name} beserta konfirmasi kehadirannya akan dihapus permanen.`
                    : `Tautan lama milik ${confirm.guest.guest_name} langsung tidak berlaku. Kirim ulang tautan yang baru.`}
                </AlertDialogDescription>
              </AlertDialogHeader>
              {alert}
              <AlertDialogFooter>
                <AlertDialogCancel>Batal</AlertDialogCancel>
                <Button
                  variant={confirm.kind === "delete" ? "destructive" : "default"}
                  disabled={pending}
                  onClick={() => {
                    const action = confirm.kind === "delete" ? deleteGuest : regenerateToken;
                    run(() => action(confirm.guest.id), () => setConfirm(null));
                  }}
                >
                  {confirm.kind === "delete" ? "Hapus Tamu" : "Buat Tautan Baru"}
                </Button>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
