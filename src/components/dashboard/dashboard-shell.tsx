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
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Shield,
  User,
  Users,
  X,
  ChevronRight,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { signOutAction } from "@/features/auth/actions";

export type DashboardUser = {
  name: string;
  email: string;
  initials: string;
  avatarUrl: string | null;
};

const navSections = [
  {
    label: "Espace",
    items: [
      { href: "/tableau-de-bord", label: "Tableau de bord", icon: LayoutDashboard },
      { href: "/annonces", label: "Annonces", icon: Megaphone },
      { href: "/reunions", label: "Goudi al jumaas", icon: CalendarDays },
      { href: "/membres", label: "Membres", icon: Users },
      { href: "/cotisations", label: "Cotisations", icon: HandCoins },
    ],
  },
  {
    label: "École",
    items: [
      { href: "/apprentissage", label: "Apprentissage", icon: GraduationCap },
    ],
  },
  {
    label: "Ressources spirituelles",
    items: [
      { href: "/zikr", label: "Zikr", icon: HeartHandshake },
      { href: "/coran", label: "Coran", icon: BookMarked },
    ],
  },
  {
    label: "Compte",
    items: [
      { href: "/profil", label: "Mon profil", icon: User },
      { href: "/administration", label: "Administration", icon: Shield },
    ],
  },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate: () => void;
}) {
  return (
    <nav
      className="flex flex-1 flex-col gap-7 overflow-y-auto px-4 py-6"
      aria-label="Navigation espace membre"
    >
      {navSections.map((section) => (
        <div key={section.label}>
          <p className="px-3 text-[10px] font-bold uppercase tracking-[2px] text-emerald-100/45">
            {section.label}
          </p>

          <ul className="mt-3 space-y-1.5">
            {section.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item.href);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200 ${
                      active
                        ? "bg-white/10 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
                        : "text-emerald-100/75 hover:bg-white/8 hover:text-white"
                    }`}
                    aria-current={active ? "page" : undefined}
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all ${
                        active
                          ? "bg-[#D8B66A]/20 text-[#E7C77E]"
                          : "bg-white/5 text-emerald-100/60 group-hover:bg-white/10 group-hover:text-[#E7C77E]"
                      }`}
                    >
                      <Icon size={19} aria-hidden="true" />
                    </span>

                    <span className="min-w-0 flex-1">{item.label}</span>

                    <ChevronRight
                      size={16}
                      className={`transition-all duration-200 ${
                        active
                          ? "translate-x-0 text-[#E7C77E] opacity-100"
                          : "-translate-x-1 text-white/30 opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
                      }`}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function UserBlock({ user }: { user: DashboardUser }) {
  return (
    <div className="border-t border-white/10 p-4">
      <Link
        href="/profil"
        className="flex items-center gap-3 rounded-2xl bg-white/[0.05] p-3 transition hover:bg-white/10"
      >
        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#D8B66A] text-sm font-bold text-[#064E3B]">
          {user.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.avatarUrl}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            user.initials
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">
            {user.name}
          </p>
          <p className="truncate text-xs text-emerald-100/55">
            {user.email}
          </p>
        </div>

        <ChevronRight size={17} className="text-white/40" />
      </Link>

      <form action={signOutAction} className="mt-3">
        <button
          type="submit"
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-emerald-100/75 transition hover:bg-white/8 hover:text-white"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg text-emerald-100/60">
            <LogOut size={18} aria-hidden="true" />
          </span>
          Se déconnecter
        </button>
      </form>
    </div>
  );
}

export function DashboardShell({
  user,
  children,
}: {
  user: DashboardUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const activeItem = navSections
    .flatMap((section) => section.items)
    .find((item) => isActive(pathname, item.href));

  const pageTitle = activeItem?.label ?? "Espace membre";

  // Fermeture avec la touche Échap et blocage du défilement
  useEffect(() => {
    if (!menuOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  // Fermer le menu lors d'un changement de page
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-[#F5F7F5]">

      {/* MENU LATÉRAL FLOTTANT */}
      <div
        className={`fixed inset-0 z-[100] ${
          menuOpen ? "visible" : "invisible pointer-events-none"
        }`}
        aria-hidden={!menuOpen}
      >
        {/* Fond sombre */}
        <button
          type="button"
          aria-label="Fermer le menu"
          tabIndex={menuOpen ? 0 : -1}
          onClick={() => setMenuOpen(false)}
          className={`absolute inset-0 h-full w-full cursor-default bg-[#071D16]/50 backdrop-blur-[3px] transition-opacity duration-300 ${
            menuOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Panneau de navigation */}
        <aside
          id="dashboard-drawer"
          aria-label="Menu principal"
          aria-modal="true"
          role="dialog"
          className={`absolute inset-y-0 left-0 flex w-[min(86vw,340px)] flex-col bg-[#063C2F] shadow-[20px_0_70px_rgba(0,0,0,0.22)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            menuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {/* En-tête du panneau */}
          <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-white/10 px-5">
            <Logo tone="light" size="sm" />

            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-emerald-100/70 transition hover:bg-white/10 hover:text-white"
              aria-label="Fermer le menu"
            >
              <X size={22} />
            </button>
          </div>

          {/* Navigation */}
          <NavLinks
            pathname={pathname}
            onNavigate={() => setMenuOpen(false)}
          />

          {/* Profil et déconnexion */}
          <UserBlock user={user} />
        </aside>
      </div>

      {/* CONTENU PRINCIPAL */}
      <div>

        {/* BARRE SUPÉRIEURE */}
        <header className="sticky top-0 z-30 border-b border-[#E5EBE7] bg-white/95 backdrop-blur-md">
          <div className="flex h-[76px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">

            {/* Gauche */}
            <div className="flex min-w-0 items-center gap-3">

              {/* Bouton d'ouverture du menu */}
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DCE7E1] bg-white text-[#064E3B] shadow-sm transition-all duration-200 hover:border-[#B7D5C5] hover:bg-emerald-50 active:scale-95"
                aria-label="Ouvrir le menu"
                aria-expanded={menuOpen}
                aria-controls="dashboard-drawer"
              >
                <Menu size={23} strokeWidth={2} />
              </button>

              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[2px] text-[#059669] sm:text-xs">
                  DETBN-UAM
                </p>

                <h1 className="truncate text-lg font-bold tracking-tight text-[#17211D] sm:text-xl">
                  {pageTitle}
                </h1>
              </div>
            </div>

            {/* Droite : Profil */}
            <div className="flex shrink-0 items-center gap-3">
              <Link
                href="/profil"
                className="hidden items-center gap-3 rounded-xl border border-[#E5EBE7] bg-[#FBFCFB] px-3 py-2 transition hover:border-[#CFE0D7] hover:bg-white sm:flex"
              >
                <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#064E3B] text-xs font-bold text-white">
                  {user.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.avatarUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    user.initials
                  )}
                </div>

                <div className="hidden min-w-0 md:block">
                  <p className="max-w-[180px] truncate text-sm font-semibold text-[#17211D]">
                    {user.name}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Mon compte
                  </p>
                </div>
              </Link>

              <Link
                href="/profil"
                className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[#064E3B] text-xs font-bold text-white ring-2 ring-emerald-50 transition hover:ring-[#D8B66A]"
                aria-label="Mon profil"
              >
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatarUrl}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  user.initials
                )}
              </Link>
            </div>
          </div>
        </header>

        {/* SURFACE DE LA PAGE : INCHANGÉE */}
        <main
          id="contenu"
          className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          <div className="mx-auto max-w-7xl">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
