import type { InputHTMLAttributes, ReactNode } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
  rightSlot?: ReactNode;
};

export function Input({
  label,
  error,
  hint,
  rightSlot,
  className = "",
  id,
  required,
  ...props
}: InputProps) {
  const inputId = id ?? props.name ?? undefined;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={inputId} className="text-sm font-medium text-[#17211D]">
          {label}
          {required && <span className="ml-1 text-[#B42318]">*</span>}
        </label>
        {hint && !error && (
          <span id={describedBy} className="text-xs text-[#64748B]">
            {hint}
          </span>
        )}
      </div>
      <div className="relative">
        <input
          id={inputId}
          required={required}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className={[
            "w-full rounded-xl border bg-white px-4 py-3.5 text-[15px] text-[#17211D] placeholder:text-[#94A3A0]",
            "transition-all duration-200 outline-none",
            "focus:border-[#059669] focus:ring-4 focus:ring-emerald-600/10",
            error ? "border-[#E7B4AE] bg-[#FFF9F8]" : "border-[#DCE7E1] hover:border-[#BFD6CA]",
            rightSlot ? "pr-12" : "",
            className,
          ].join(" ")}
          {...props}
        />
        {rightSlot && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-3">{rightSlot}</div>
        )}
      </div>
      {error && (
        <p id={describedBy} role="alert" className="text-sm text-[#B42318]">
          {error}
        </p>
      )}
    </div>
  );
}
