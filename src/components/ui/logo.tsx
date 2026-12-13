import Link from "next/link";
import { BookOpen } from "lucide-react";

type LogoProps = {
  size?: "sm" | "md";
  tone?: "light" | "dark";
  showTagline?: boolean;
};

export function Logo({ size = "md", tone = "dark", showTagline = true }: LogoProps) {
  const iconSize = size === "sm" ? "h-10 w-10" : "h-12 w-12";
  const iconInner = size === "sm" ? 20 : 24;
  const title = size === "sm" ? "text-lg" : "text-xl";
  const isDark = tone === "dark";

  return (
    <Link href="/" className="group inline-flex items-center gap-3">
      <div
        className={`${iconSize} flex items-center justify-center rounded-2xl ${
          isDark
            ? "bg-[#064E3B] text-white shadow-lg shadow-emerald-900/10"
            : "bg-white/12 text-[#E7C77E] ring-1 ring-white/15"
        } transition-transform duration-300 group-hover:scale-[1.03]`}
      >
        <BookOpen size={iconInner} />
      </div>
      <div className="leading-tight">
        <p className={`${title} font-extrabold tracking-tight ${isDark ? "text-[#064E3B]" : "text-white"}`}>
          DETBN-UAM
        </p>
        {showTagline && (
          <p
            className={`text-[10px] font-semibold uppercase tracking-[2px] ${
              isDark ? "text-[#64748B]" : "text-emerald-100/70"
            }`}
          >
            Espace communautaire
          </p>
        )}
      </div>
    </Link>
  );
}
