"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    BookMarked,
    CalendarDays,
    ChevronRight,
    GraduationCap,
    HeartHandshake,
    LayoutDashboard,
    LogIn,
    Megaphone,
    Menu,
    User,
    Users,
    X,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";

const navSections = [
    {
        label: "Communauté",
        items: [
            { href: "/tableau-de-bord", label: "Tableau de bord", icon: LayoutDashboard },
            { href: "/annonces", label: "Annonces", icon: Megaphone },
            { href: "/reunions", label: "Goudi al jumaas", icon: CalendarDays },
            { href: "/membres", label: "Membres", icon: Users },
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
];

function isActive(pathname: string, href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
}

export function ApprentissageShell({
    children,
}: {
    children: React.ReactNode;
}) {
    const pathname = usePathname();
    const [menuOpen, setMenuOpen] = useState(false);

    const activeItem = navSections
        .flatMap((section) => section.items)
        .find((item) => isActive(pathname, item.href));

    const pageTitle = activeItem?.label ?? "Apprentissage";

    useEffect(() => {
        if (!menuOpen) return;

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") setMenuOpen(false);
        };

        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", handleEscape);

        return () => {
            document.body.style.overflow = "";
            window.removeEventListener("keydown", handleEscape);
        };
    }, [menuOpen]);

    useEffect(() => {
        setMenuOpen(false);
    }, [pathname]);

    return (
        <div className="min-h-screen bg-[#F5F7F5]">
            {/* MENU LATÉRAL */}
            <div
                className={`fixed inset-0 z-[100] ${menuOpen ? "visible" : "invisible pointer-events-none"
                    }`}
                aria-hidden={!menuOpen}
            >
                <button
                    type="button"
                    aria-label="Fermer le menu"
                    tabIndex={menuOpen ? 0 : -1}
                    onClick={() => setMenuOpen(false)}
                    className={`absolute inset-0 h-full w-full bg-[#071D16]/50 backdrop-blur-[3px] transition-opacity duration-300 ${menuOpen ? "opacity-100" : "opacity-0"
                        }`}
                />

                <aside
                    id="apprentissage-drawer"
                    aria-label="Menu principal"
                    aria-modal="true"
                    role="dialog"
                    className={`absolute inset-y-0 left-0 flex w-[min(86vw,340px)] flex-col bg-[#063C2F] shadow-[20px_0_70px_rgba(0,0,0,0.22)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${menuOpen ? "translate-x-0" : "-translate-x-full"
                        }`}
                >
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

                    <nav
                        className="flex flex-1 flex-col gap-7 overflow-y-auto px-4 py-6"
                        aria-label="Navigation principale"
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
                                                    onClick={() => setMenuOpen(false)}
                                                    className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all ${active
                                                            ? "bg-white/10 text-white"
                                                            : "text-emerald-100/75 hover:bg-white/8 hover:text-white"
                                                        }`}
                                                    aria-current={active ? "page" : undefined}
                                                >
                                                    <span
                                                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${active
                                                                ? "bg-[#D8B66A]/20 text-[#E7C77E]"
                                                                : "bg-white/5 text-emerald-100/60 group-hover:bg-white/10 group-hover:text-[#E7C77E]"
                                                            }`}
                                                    >
                                                        <Icon size={19} />
                                                    </span>

                                                    <span className="min-w-0 flex-1">
                                                        {item.label}
                                                    </span>

                                                    <ChevronRight
                                                        size={16}
                                                        className={active ? "text-[#E7C77E]" : "text-white/30"}
                                                    />
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        ))}
                    </nav>

                    <div className="border-t border-white/10 p-4">
                        <Link
                            href="/connexion"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-emerald-100/75 transition hover:bg-white/10 hover:text-white"
                        >
                            <span className="flex h-9 w-9 items-center justify-center rounded-lg text-[#E7C77E]">
                                <LogIn size={19} />
                            </span>
                            Se connecter
                        </Link>

                        <Link
                            href="/inscription"
                            onClick={() => setMenuOpen(false)}
                            className="mt-2 flex items-center gap-3 rounded-xl bg-[#D8B66A] px-3 py-3 text-sm font-bold text-[#063C2F] transition hover:bg-[#E7C77E]"
                        >
                            <User size={19} />
                            Créer un compte
                        </Link>
                    </div>
                </aside>
            </div>

            {/* BARRE SUPÉRIEURE */}
            <header className="sticky top-0 z-30 border-b border-[#E5EBE7] bg-white/95 backdrop-blur-md">
                <div className="flex h-[76px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMenuOpen(true)}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DCE7E1] bg-white text-[#064E3B] shadow-sm transition hover:bg-emerald-50 active:scale-95"
                            aria-label="Ouvrir le menu"
                            aria-expanded={menuOpen}
                            aria-controls="apprentissage-drawer"
                        >
                            <Menu size={23} />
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

                    <Link
                        href="/connexion"
                        className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#08634A]"
                    >
                        <LogIn size={17} />
                        <span className="hidden sm:inline">Connexion</span>
                    </Link>
                </div>
            </header>

            {/* CONTENU */}
            <main
                id="contenu"
                className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
            >
                <div className="mx-auto max-w-7xl">
                    {children}
                </div>
            </main>
        </div>
    );
}