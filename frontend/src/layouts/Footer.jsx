import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { SITE_PUBLISHER_NAME } from '../config/legal.js';
import { OPEN_CONSENT_EVENT } from '../privacy/consent.js';

const LEGAL_LINK_CLASS = 'link link-primary inline-flex min-h-11 items-center rounded-field px-2.5 text-sm font-medium transition-colors hover:bg-primary/10';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-base-300 bg-base-100">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <img
            src="/icons/icon.svg"
            alt=""
            width="36"
            height="36"
            aria-hidden="true"
            className="size-9 shrink-0 rounded-field"
          />
          <div className="min-w-0">
            <p className="text-sm font-bold text-base-content">Carnet de notes</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-base-content/70">
              <ShieldCheck className="size-3.5 shrink-0 text-success" aria-hidden="true" />
              Vos données restent sur votre appareil, même hors connexion.
            </p>
          </div>
        </div>
        <nav aria-label="Informations légales et cookies" className="flex flex-wrap items-center gap-1">
          <Link to="/conditions-generales" className={LEGAL_LINK_CLASS}>
            Conditions générales
          </Link>
          <Link to="/politique-de-confidentialite" className={LEGAL_LINK_CLASS}>
            Politique de confidentialité
          </Link>
          <button
            type="button"
            className={LEGAL_LINK_CLASS}
            onClick={() => globalThis.dispatchEvent?.(new Event(OPEN_CONSENT_EVENT))}
          >
            Gérer les cookies
          </button>
        </nav>
      </div>
      <div className="border-t border-base-200 bg-base-200/40">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs text-base-content/70 sm:px-6">
          <span>© {new Date().getFullYear()} {SITE_PUBLISHER_NAME} · Éditeur du service</span>
          <span>Aucun traceur de mesure ou publicitaire · Fonctionne hors ligne</span>
        </div>
      </div>
    </footer>
  );
}
