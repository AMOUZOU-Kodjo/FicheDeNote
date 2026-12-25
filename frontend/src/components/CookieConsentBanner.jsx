import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  OPEN_CONSENT_EVENT,
  readConsent,
  saveConsent,
} from '../privacy/consent.js';

/** Bandeau de consentement : « Accepter » et « Refuser » ont exactement la même visibilité. */
export function CookieConsentBanner() {
  const [consent, setConsent] = useState(readConsent);
  const [open, setOpen] = useState(() => readConsent() === null);
  const [fromFooter, setFromFooter] = useState(false);

  useEffect(() => {
    function onOpen() {
      setConsent(readConsent());
      setFromFooter(true);
      setOpen(true);
    }
    globalThis.addEventListener?.(OPEN_CONSENT_EVENT, onOpen);
    return () => globalThis.removeEventListener?.(OPEN_CONSENT_EVENT, onOpen);
  }, []);

  if (!open) return null;

  function choose(choice) {
    setConsent(saveConsent(choice));
    setOpen(false);
    setFromFooter(false);
  }

  const buttonClass = 'btn btn-primary min-h-11 flex-1 rounded-field';

  return (
    <section
      role="region"
      aria-label="Consentement aux cookies"
      data-testid="cookie-consent-banner"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-base-300 bg-base-100 px-4 py-4 shadow-lg sm:px-6"
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 lg:flex-row lg:items-center lg:gap-6">
        <div className="flex-1 text-sm text-base-content/80">
          <h2 className="font-semibold text-base-content">
            {fromFooter ? 'Votre choix sur les cookies' : 'Cookies et confidentialité'}
          </h2>
          <p className="mt-1">
            Nous n’utilisons <span className="font-medium text-base-content">aucun traceur publicitaire ni de mesure d’audience</span>.
            Seuls le stockage strictement nécessaire au fonctionnement (session, données locales hors ligne et mémorisation
            de votre choix) est utilisé, sans consentement requis. Si des traceurs optionnels étaient ajoutés plus tard,
            ils ne seraient activés qu’après votre accord.{' '}
            <Link to="/politique-de-confidentialite" className="link link-primary inline-flex min-h-11 items-center">
              En savoir plus
            </Link>
            .
          </p>
          {fromFooter && consent && (
            <p className="mt-1 text-xs text-base-content/70" role="status">
              Choix actuel : {consent.choice === 'accepted' ? 'Accepter' : 'Refuser'}. Vous pouvez le modifier à tout moment.
            </p>
          )}
        </div>
        <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto lg:min-w-72">
          <button type="button" className={buttonClass} onClick={() => choose('accepted')}>
            Accepter
          </button>
          <button type="button" className={buttonClass} onClick={() => choose('refused')}>
            Refuser
          </button>
          {fromFooter && (
            <button
              type="button"
              className="btn btn-ghost min-h-11 rounded-field"
              onClick={() => { setOpen(false); setFromFooter(false); }}
            >
              Fermer
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
