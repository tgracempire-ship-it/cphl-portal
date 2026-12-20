"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export function NotificationsClient({
  notifications,
  canMutate,
}: {
  notifications: Array<{
    id: string;
    title: string;
    message: string;
    priority: string;
    category: string;
    linkUrl: string | null;
    isRead: boolean;
    createdAt: string;
  }>;
  canMutate: boolean;
}) {
  const router = useRouter();

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    router.refresh();
  }

  return (
    <div className="notifications-workspace space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground">
            Notifications &amp; Escalations
          </h1>
          <p className="mt-1 text-sm text-foreground-muted">
            Prioritized certificate expiry reminders, review updates, and safety
            escalations.
          </p>
        </div>
        {canMutate && notifications.some((n) => !n.isRead) && (
          <Button variant="outline" size="sm" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </Button>
        )}
      </div>

      <div className="space-y-3">
        {notifications.map((n) => (
          <div
            key={n.id}
            className={`card-surface p-4 transition-colors ${
              !n.isRead ? "notification-unread" : "notification-read"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-foreground-subtle" />
                <span className="text-sm font-semibold text-foreground">
                  {n.title}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={statusBadgeVariant(n.priority)}>
                  {n.priority}
                </Badge>
                <span className="text-[11px] text-foreground-subtle tabular-nums">
                  {formatDateTime(n.createdAt)}
                </span>
              </div>
            </div>
            <p className="mt-1.5 pl-6 text-sm text-foreground-muted">
              {n.message}
            </p>
            {n.linkUrl && (
              <div className="mt-2 pl-6">
                <Link
                  href={n.linkUrl}
                  className="text-xs font-medium text-secondary hover:underline"
                >
                  Open related record →
                </Link>
              </div>
            )}
          </div>
        ))}
        {notifications.length === 0 && (
          <div className="card-surface p-10 text-center text-sm text-foreground-subtle">
            Your notification inbox is clear.
          </div>
        )}
      </div>
    </div>
  );
}
