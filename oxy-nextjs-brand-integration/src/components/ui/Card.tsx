import { cn } from "@/lib/utils";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "hover" | "interactive";
}

export const Card = ({
  className,
  variant = "default",
  children,
  ...props
}: CardProps) => {
  const variants = {
    default:
      "bg-oxy-navy-900/80 border border-oxy-border rounded-xl p-6 backdrop-blur-sm",
    hover:
      "bg-oxy-navy-900/80 border border-oxy-border rounded-xl p-6 backdrop-blur-sm transition-all duration-200 hover:border-oxy-border/50 hover:shadow-xl hover:shadow-oxy-cyan-400/5",
    interactive:
      "bg-oxy-navy-900/80 border border-oxy-border rounded-xl p-6 backdrop-blur-sm transition-all duration-200 hover:border-oxy-cyan-400/50 hover:shadow-lg hover:shadow-oxy-cyan-400/10 cursor-pointer",
  };

  return (
    <div className={cn(variants[variant], className)} {...props}>
      {children}
    </div>
  );
};

export const CardHeader = ({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("mb-4", className)} {...props}>
    {children}
  </div>
);

export const CardTitle = ({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) => (
  <h3
    className={cn("text-xl font-semibold text-oxy-text", className)}
    {...props}
  >
    {children}
  </h3>
);

export const CardDescription = ({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) => (
  <p className={cn("mt-1 text-oxy-muted", className)} {...props}>
    {children}
  </p>
);

export const CardContent = ({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn(className)} {...props}>
    {children}
  </div>
);

export const CardFooter = ({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("mt-4 flex items-center gap-2", className)} {...props}>
    {children}
  </div>
);
