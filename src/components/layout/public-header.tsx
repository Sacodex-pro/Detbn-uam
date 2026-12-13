"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookMarked,
  CalendarDays,
  GraduationCap,
  HandCoins,
  HeartHandshake,
  Megaphone,
  Menu,
  Users,
  X,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { buttonClasses } from "@/components/ui/button";

const navItems = [
  { href: "/zikr", label: "Zikr", icon: HeartHandshake },
  { href: "/reunions", label: "Goudi al jumaas", icon: CalendarDays },
  { href: "/membres", label: "Membres", icon: Users },
  { href: "/cotisations", label: "Cotisations", icon: HandCoins },
  { href: "/annonces", label: "Annonces", icon: Megaphone },
  { href: "/apprentissage", label: "Apprentissage", icon: GraduationCap },
  { href: "/coran", label: "Coran", icon: BookMarked },
];

export function PublicHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const hideConnexion =
    pathname === "/administration" ||
    pathname.startsWith("/administration/");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();

    window.addEventListener("scroll", onScroll, { passive: true });

    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;

    const onResize = () => {
      if (window.innerWidth >= 768) setOpen(false);
    };

    window.addEventListener("resize", onResize);

    return () => window.removeEventListener("resize", onResize);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b transition-all duration-300 ${scrolled
            ? "border-[#DCE7E1]/80 bg-white/95 shadow-[0_4px_20px_rgba(23,33,29,0.04)] backdrop-blur-md"
            : "border-transparent bg-white/90 backdrop-blur-sm"
          }`}
      >
        {/* Bande verte animée en haut */}
        <div className="relative h-[7px] w-full overflow-hidden bg-[#064E3B]">
          <div className="absolute inset-0 animate-[green-wave_4s_ease-in-out_infinite] bg-gradient-to-r from-[#064E3B] via-[#10B981] to-[#064E3B]" />
          <div className="absolute inset-y-0 left-0 w-1/3 animate-[green-light_5s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-[#D8B66A]/80 to-transparent blur-[2px]" />
        </div>

        <div className="mx-auto flex h-[136px] max-w-7xl items-end justify-between gap-3 px-5 pb-3 md:h-[76px] md:items-center md:pb-0 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#DCE7E1] bg-white text-[#064E3B] shadow-sm transition hover:bg-emerald-50 active:scale-[0.98] md:hidden"
              aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
              aria-expanded={open}
              aria-controls="mobile-nav"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>

            <Logo />
          </div>

          <nav
            className="hidden items-center gap-1 md:flex"
            aria-label="Navigation principale"
          >
            {navItems.slice(0, 5).map((item) => {
              const active = isActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors duration-200 ${active
                      ? "text-[#064E3B]"
                      : "text-[#52625C] hover:bg-emerald-50/70 hover:text-[#064E3B]"
                    }`}
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}

                  {active && (
                    <span className="absolute inset-x-3 -bottom-[23px] h-[2px] rounded-full bg-[#C9A45C]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Actions ordinateur */}
          <div className="hidden items-center gap-2 md:flex">
            {!hideConnexion && (
              <Link
                href="/connexion"
                className={buttonClasses({
                  variant: "ghost",
                  size: "sm",
                })}
              >
                Connexion
              </Link>
            )}

            <Link
              href="/inscription"
              className={buttonClasses({
                variant: "primary",
                size: "sm",
              })}
            >
              Rejoindre
            </Link>
          </div>

          {/* Action mobile */}
          <div className="flex items-center gap-2 md:hidden">
            {!hideConnexion && (
              <Link
                href="/connexion"
                className={buttonClasses({
                  variant: "ghost",
                  size: "sm",
                  className: "px-3",
                })}
              >
                Connexion
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Menu mobile */}
      <div
        className={`fixed inset-0 z-[70] md:hidden ${open ? "" : "pointer-events-none"
          }`}
        aria-hidden={!open}
      >
        <div
          className={`absolute inset-0 bg-[#17211D]/45 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"
            }`}
          onClick={() => setOpen(false)}
        />

        <aside
          id="mobile-nav"
          className={`absolute inset-y-0 left-0 flex w-[min(84vw,320px)] flex-col bg-[#063C2F] shadow-2xl transition-transform duration-300 ease-out ${open ? "translate-x-0" : "-translate-x-full"
            }`}
        >
          <div className="flex h-[76px] items-center justify-between border-b border-white/10 px-5">
            <Logo tone="light" size="sm" />

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-emerald-100/80 transition hover:bg-white/10 hover:text-white"
              aria-label="Fermer le menu"
            >
              <X size={20} />
            </button>
          </div>

          <nav
            className="flex flex-1 flex-col gap-1 overflow-y-auto px-4 py-5"
            aria-label="Navigation mobile"
          >
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[1.6px] text-emerald-100/45">
              Menu
            </p>

            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200 ${active
                      ? "bg-white/12 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
                      : "text-emerald-100/80 hover:bg-white/6 hover:text-white"
                    }`}
                  aria-current={active ? "page" : undefined}
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${active
                        ? "bg-[#D8B66A]/18 text-[#E7C77E]"
                        : "text-emerald-100/60 group-hover:text-[#E7C77E]"
                      }`}
                  >
                    <Icon size={18} aria-hidden="true" />
                  </span>

                  <span className="min-w-0 flex-1">{item.label}</span>

                  {active && (
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-[#E7C77E]"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Actions du menu mobile */}
          <div className="border-t border-white/10 p-4">
            <div
              className={`grid gap-3 ${hideConnexion ? "grid-cols-1" : "grid-cols-2"
                }`}
            >
              {!hideConnexion && (
                <Link
                  href="/connexion"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center justify-center rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/8"
                >
                  Connexion
                </Link>
              )}

              <Link
                href="/inscription"
                onClick={() => setOpen(false)}
                className="inline-flex items-center justify-center rounded-xl bg-[#D8B66A] px-4 py-3 text-sm font-semibold text-[#063C2F] transition hover:bg-[#E3C57B]"
              >
                Rejoindre
              </Link>
            </div>
          </div>
        </aside>
      </div>

      <style jsx global>{`
        @keyframes green-wave {
          0% {
            transform: translateX(-70%);
            opacity: 0.7;
          }
          50% {
            transform: translateX(0%);
            opacity: 1;
          }
          100% {
            transform: translateX(70%);
            opacity: 0.7;
          }
        }

        @keyframes green-light {
          0% {
            transform: translateX(-120%);
          }
          100% {
            transform: translateX(420%);
          }
        }
      `}</style>
    </>
  );
}