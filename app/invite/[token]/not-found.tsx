import { MessagePage } from "@/components/invite/message-page";

export default function NotFound() {
  return (
    <MessagePage title="Undangan tidak ditemukan">
      <p>Tautan ini tidak dikenali atau sudah tidak berlaku.</p>
      <p>Silakan buka kembali tautan dari pesan WhatsApp yang Bapak/Ibu terima, atau hubungi keluarga penyelenggara.</p>
    </MessagePage>
  );
}
