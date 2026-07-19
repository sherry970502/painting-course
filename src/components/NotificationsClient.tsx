"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function NotificationsClient({ hasUnread }: { hasUnread: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  if (!hasUnread) return null;
  return (
    <button
      className="btn btn-ghost text-sm"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch("/api/notifications/read", { method: "POST" });
        router.refresh();
        setBusy(false);
      }}
    >
      全部标为已读
    </button>
  );
}
