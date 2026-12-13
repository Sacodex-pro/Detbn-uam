import Link from "next/link";
import { BookOpen, Mail, MapPin } from "lucide-react";
import { Logo } from "@/components/ui/logo";

const platformLinks = [
  { href: "/", label: "Accueil" },
  { href: "/presentation", label: "Présentation" },
  { href: "/#fonctionnalites", label: "Fonctionnalités" },
];

const accountLinks = [
  { href: "/connexion", label: "Connexion" },
  { href: "/inscription", label: "Créer un compte" },
  { href: "/mot-de-passe-oublie", label: "Mot de passe oublié" },
];

export function PublicFooter() {
  return (
    <footer id="contact" className="relative overflow-hidden bg-[#022C22] text-white">
      <div
        className="pointer-events-none absolute -right-24 -top-32 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:py-12">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {/* Identité */}
          <div className="animate-[fadeInUp_0.7s_ease-out_both]">
            <Logo tone="light" />

            <p className="mt-4 max-w-xs text-sm leading-6 text-emerald-100/65">
              La plateforme numérique de la Daïra DETBN-UAM.
            </p>

            <div className="mt-5 flex flex-wrap gap-3 text-xs text-emerald-100/65">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2">
                <BookOpen size={14} className="text-[#E7C77E]" />
                Spiritualité
              </span>

              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2">
                <MapPin size={14} className="text-[#E7C77E]" />
                DETBN-UAM
              </span>
            </div>
          </div>

          {/* Navigation */}
          <div className="animate-[fadeInUp_0.7s_0.15s_ease-out_both]">
            <h3 className="text-sm font-semibold text-[#E7C77E]">
              Navigation
            </h3>

            <ul className="mt-4 space-y-3">
              {platformLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-block text-sm text-emerald-100/65 transition-all duration-300 hover:translate-x-1 hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Espace membre */}
          <div className="animate-[fadeInUp_0.7s_0.3s_ease-out_both]">
            <h3 className="text-sm font-semibold text-[#E7C77E]">
              Espace membre
            </h3>

            <ul className="mt-4 space-y-3">
              {accountLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-block text-sm text-emerald-100/65 transition-all duration-300 hover:translate-x-1 hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>

            <a
              href="#contact"
              className="mt-5 inline-flex items-center gap-2 text-xs text-emerald-100/60 transition-colors hover:text-[#E7C77E]"
            >
              <Mail size={14} className="text-[#E7C77E]" />
              Contacter l’administration
            </a>
          </div>
        </div>

        {/* Bas du footer */}
        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-emerald-100/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 DETBN-UAM. Tous droits réservés.</p>

          <p className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C9A45C]" />
            Foi · Fraternité · Partage
          </p>
        </div>
      </div>
    </footer>
  );
}