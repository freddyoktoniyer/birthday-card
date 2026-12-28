import { Check, Clock, X } from "lucide-react";
import type { RsvpStatus } from "@/lib/types";

export type StatusKey = RsvpStatus | "pending";

export const STATUS_LABEL: Record<StatusKey, string> = {
  attending: "Hadir",
  not_attending: "Tidak Hadir",
  pending: "Belum Konfirmasi",
};

const STYLE = {
  attending: { icon: Check, className: "bg-[#e3ecdf] text-[#2f5130]" },
  not_attending: { icon: X, className: "bg-[#f3e1dc] text-[#83301f]" },
  pending: { icon: Clock, className: "bg-sand text-charcoal" },
};

export function StatusBadge({ status }: { status: StatusKey }) {
  const { icon: Icon, className } = STYLE[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold whitespace-nowrap ${className}`}>
      <Icon aria-hidden="true" className="size-4" /> {STATUS_LABEL[status]}
    </span>
  );
}
