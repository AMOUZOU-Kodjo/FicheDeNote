import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-base-300 bg-base-100/80 px-4 py-3 sm:px-6">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 text-xs text-base-content/70">
        <span>Carnet de notes · Vos données restent sur votre appareil</span>
        <Link to="/politique-de-confidentialite" className="link link-primary">
          Politique de confidentialité
        </Link>
      </div>
    </footer>
  );
}
