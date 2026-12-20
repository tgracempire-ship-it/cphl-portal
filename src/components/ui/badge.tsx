import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-wide border whitespace-nowrap",
  {
    variants: {
      variant: {
        neutral: "bg-surface-muted text-foreground-muted border-border",
        primary: "bg-primary/10 text-primary border-primary/20",
        success: "bg-success-soft text-success border-success/20",
        warning: "bg-warning-soft text-warning border-warning/25",
        danger: "bg-danger-soft text-danger border-danger/25",
        info: "bg-info-soft text-info border-info/25",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export function statusBadgeVariant(
  status: string
): "success" | "warning" | "danger" | "info" | "neutral" {
  switch (status.toUpperCase()) {
    case "APPROVED":
    case "VALID":
    case "CLEARED":
    case "COMPLETED":
    case "CLOSED":
    case "RESOLVED":
    case "VERIFIED":
      return "success";
    case "UNDER_REVIEW":
    case "IN_PROGRESS":
    case "READY_FOR_REVIEW":
    case "ACTIVE":
    case "RENEWED":
    case "INVESTIGATING":
    case "CAPA_IN_PROGRESS":
      return "info";
    case "EXPIRING_SOON":
    case "REVISIONS_REQUESTED":
    case "PENDING_RETRAINING":
    case "MEDIUM":
    case "HIGH":
      return "warning";
    case "EXPIRED":
    case "CRITICAL":
    case "RESTRICTED":
    case "URGENT":
      return "danger";
    default:
      return "neutral";
  }
}

export function formatStatusLabel(status: string): string {
  return status
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
