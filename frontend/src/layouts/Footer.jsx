import { Link } from 'react-router-dom';
import { SITE_PUBLISHER_NAME } from '../config/legal.js';
import { OPEN_CONSENT_EVENT } from '../privacy/consent.js';

export function Footer() {
  return (
    <footer className="border-t border-base-300 bg-base-100/80 px-4 py-3 sm:px-6">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 text-xs text-base-content/70">
        <span>Carnet de notes · {SITE_PUBLISHER_NAME} · Vos données restent sur votre appareil</span>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link to="/conditions-generales" className="link link-primary inline-flex min-h-11 items-center">
            Conditions générales
          </Link>
          <Link to="/politique-de-confidentialite" className="link link-primary inline-flex min-h-11 items-center">
            Politique de confidentialité
          </Link>
          <button
            type="button"
            className="link link-primary inline-flex min-h-11 items-center"
            onClick={() => globalThis.dispatchEvent?.(new Event(OPEN_CONSENT_EVENT))}
          >
            Gérer les cookies
          </button>
        </div>
      </div>
    </footer>
  );
}
