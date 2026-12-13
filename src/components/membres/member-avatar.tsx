"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, ZoomIn } from "lucide-react";

type MemberAvatarProps = {
  src: string;
  alt: string;
};

export default function MemberAvatar({
  src,
  alt,
}: MemberAvatarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const historyEntryActive = useRef(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Gestion du bouton Retour du téléphone et du navigateur.
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (event.state?.memberAvatarModal) {
        historyEntryActive.current = true;
        setIsOpen(true);
      } else {
        historyEntryActive.current = false;
        setIsOpen(false);
      }
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  // Bloquer le défilement lorsque la photo est ouverte.
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closePhoto();
      }
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  function openPhoto() {
    if (isOpen) return;

    window.history.pushState(
      {
        ...window.history.state,
        memberAvatarModal: true,
      },
      ""
    );

    historyEntryActive.current = true;
    setIsOpen(true);
  }

  function closePhoto() {
    if (historyEntryActive.current) {
      window.history.back();
    } else {
      setIsOpen(false);
    }
  }

  return (
    <>
      {/* PHOTO MINIATURE */}
      <button
        type="button"
        onClick={openPhoto}
        aria-label={`Afficher la photo de ${alt}`}
        className="group relative block h-full w-full cursor-pointer overflow-hidden"
      >
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        <span className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition-all duration-200 group-hover:bg-black/30 group-hover:opacity-100">
          <ZoomIn size={22} />
        </span>
      </button>

      {/* PHOTO AGRANDIE */}
      {mounted &&
        isOpen &&
        createPortal(
          <div
            onClick={closePhoto}
            className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/95 p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={`Photo de ${alt}`}
          >
            {/* BOUTON FERMER */}
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                closePhoto();
              }}
              aria-label="Fermer la photo"
              className="absolute right-4 top-4 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white shadow-lg transition hover:bg-white/30 active:scale-95"
            >
              <X size={27} />
            </button>

            {/* IMAGE */}
            <img
              src={src}
              alt={alt}
              onClick={(event) => event.stopPropagation()}
              className="max-h-[90vh] max-w-[95vw] select-none object-contain"
            />
          </div>,
          document.body
        )}
    </>
  );
}