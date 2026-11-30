import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  ...props
}: ButtonProps) {
  const baseStyles =
    "inline-flex items-center justify-center font-medium rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-white/20 disabled:opacity-50 disabled:cursor-not-allowed select-none cursor-pointer";

  const variants = {
    primary:
      "bg-zinc-100 text-zinc-950 hover:bg-white border border-white/20 shadow-xs",
    secondary:
      "bg-white/[0.07] text-zinc-200 hover:bg-white/[0.12] border border-white/10",
    outline:
      "bg-transparent text-zinc-200 hover:bg-white/[0.06] border border-white/10 hover:border-white/20",
    ghost:
      "bg-transparent text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06]",
    danger:
      "bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 border border-rose-500/30",
  };

  const sizes = {
    sm: "h-7 px-2.5 text-xs gap-1.5",
    md: "h-8 px-3 text-xs gap-2",
    lg: "h-9 px-4 text-sm gap-2",
  };

  return (
    <button
      disabled={disabled || loading}
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading ? (
        <span className="inline-block w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : null}
      {children}
    </button>
  );
}
