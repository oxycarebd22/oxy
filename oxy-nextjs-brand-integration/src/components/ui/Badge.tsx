import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    "primary" | "success" | "warning" | "danger" | "default" | "outline";
  size?: "sm" | "md";
}

export const Badge = ({
  className,
  variant = "default",
  size = "md",
  children,
  ...props
}: BadgeProps) => {
  const variants = {
    default: "bg-oxy-navy-800 text-oxy-text border border-oxy-border",
    primary:
      "bg-oxy-blue-600/20 text-oxy-blue-400 border border-oxy-blue-600/30",
    success: "bg-green-600/20 text-green-400 border border-green-600/30",
    warning: "bg-yellow-600/20 text-yellow-400 border border-yellow-600/30",
    danger: "bg-red-600/20 text-red-400 border border-red-600/30",
    outline: "bg-transparent text-oxy-muted border border-oxy-border",
  };

  const sizes = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-2.5 py-0.5 text-xs",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-medium",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
};

interface StatusBadgeProps {
  status:
    | "draft"
    | "in_review"
    | "approved"
    | "published"
    | "scheduled"
    | "archived"
    | "rejected";
  size?: "sm" | "md";
}

export const StatusBadge = ({ status, size = "md" }: StatusBadgeProps) => {
  const statusConfig = {
    draft: { label: "Draft", variant: "default" as const },
    in_review: { label: "In Review", variant: "warning" as const },
    approved: { label: "Approved", variant: "success" as const },
    published: { label: "Published", variant: "primary" as const },
    scheduled: { label: "Scheduled", variant: "primary" as const },
    archived: { label: "Archived", variant: "outline" as const },
    rejected: { label: "Rejected", variant: "danger" as const },
  };

  const config = statusConfig[status];
  return (
    <Badge variant={config.variant} size={size}>
      {config.label}
    </Badge>
  );
};
