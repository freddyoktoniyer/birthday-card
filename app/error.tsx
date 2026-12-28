"use client";

import { MessagePage } from "@/components/invite/message-page";

export default function ErrorPage() {
  return (
    <MessagePage title="Mohon maaf, terjadi gangguan">
      <p>Halaman belum dapat ditampilkan. Silakan coba lagi sebentar lagi.</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="min-h-14 rounded-full bg-charcoal px-9 text-lg font-bold text-white hover:bg-black"
      >
        Muat Ulang
      </button>
    </MessagePage>
  );
}
