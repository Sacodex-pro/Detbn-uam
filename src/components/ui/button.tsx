import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "gold" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary:
    "bg-[#064E3B] text-white shadow-lg shadow-emerald-900/10 hover:bg-[#059669] focus-visible:outline-[#064E3B]",
  secondary:
    "bg-white text-[#064E3B] border border-[#DCE7E1] hover:bg-emerald-50 hover:border-[#BFD6CA] focus-visible:outline-[#064E3B]",
  ghost:
    "bg-transparent text-[#064E3B] hover:bg-emerald-50 focus-visible:outline-[#064E3B]",
  gold:
    "bg-[#D8B66A] text-[#17211D] shadow-lg shadow-amber-900/10 hover:bg-[#E7C77E] focus-visible:outline-[#C9A45C]",
  danger:
    "bg-[#B42318] text-white hover:bg-[#912018] focus-visible:outline-[#B42318]",
};

const sizes: Record<Size, string> = {
  sm: "px-4 py-2.5 text-sm rounded-xl",
  md: "px-5 py-3.5 text-sm rounded-xl",
  lg: "px-7 py-4 text-base rounded-xl",
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  className = "",
}: { variant?: Variant; size?: Size; className?: string } = {}) {
  return [
    "inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200",
    "active:translate-y-[1px] disabled:opacity-60 disabled:pointer-events-none",
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2",
    variants[variant],
    sizes[size],
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
};

export function Button({
  variant = "primary",
  size = "md",
  loading,
  leftIcon,
  rightIcon,
  className = "",
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={buttonClasses({ variant, size, className })}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current"
        />
      ) : (
        leftIcon
      )}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
}
