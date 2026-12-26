import { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Home } from 'lucide-react';
import { NAVIGATION } from '../config/navigation.js';
import { Button } from '../components/Button.jsx';

function MenuItems({ collapsed, onSelect }) {
  return (
    <nav aria-label="Navigation principale" className="menu w-full gap-1 p-2">
      {NAVIGATION.map(({ to, label, icon: Icon }) => (
        <li key={to}>
          <NavLink
            to={to}
            end
            title={collapsed ? label : undefined}
            aria-label={label}
            onClick={onSelect}
            className={({ isActive }) =>
              `min-h-11 flex items-center gap-3 ${isActive ? 'menu-active font-semibold' : ''} ${
                collapsed ? 'justify-center' : ''
              }`
            }
          >
            <Icon className="size-5 shrink-0" aria-hidden="true" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        </li>
      ))}
    </nav>
  );
}

function HomeLink({ collapsed, onSelect }) {
  return (
    <div className={`mt-auto border-t border-base-300 p-2 ${collapsed ? 'flex justify-center' : ''}`}>
      <NavLink
        to="/"
        end
        title={collapsed ? 'Retour à l’accueil' : undefined}
        aria-label="Retour à l’accueil"
        onClick={onSelect}
        className={({ isActive }) =>
          `btn btn-ghost min-h-11 rounded-field normal-case ${
            collapsed ? 'w-11 justify-center px-0' : 'w-full justify-start gap-3 px-3'
          } ${isActive ? 'bg-primary/10 font-semibold text-primary' : 'text-base-content'}`
        }
      >
        <Home className="size-5 shrink-0" aria-hidden="true" />
        {!collapsed && <span>Retour à l’accueil</span>}
      </NavLink>
    </div>
  );
}

export function Sidebar({ sidebar }) {
  const { isDesktop, desktopOpen, mobileOpen, toggleDesktop, closeMobile } = sidebar;

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeMobile();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, closeMobile]);

  if (isDesktop) {
    return (
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-base-300 bg-base-100 lg:flex ${
          desktopOpen ? 'w-64' : 'w-20'
        }`}
      >
        <div
          className={`flex items-center gap-1 border-b border-base-300 p-2 ${
            desktopOpen ? 'justify-between' : 'flex-col gap-1'
          }`}
        >
          <div className={`flex min-w-0 items-center gap-2 ${desktopOpen ? '' : 'justify-center'}`}>
            <img src="/icons/icon.svg" alt="" width="36" height="36" className="size-9 shrink-0 rounded-field" />
            {desktopOpen && <span className="truncate font-bold text-primary">Carnet de notes</span>}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className={desktopOpen ? 'min-w-11' : 'w-11 min-w-11 px-0'}
            aria-label={desktopOpen ? 'Réduire le menu' : 'Déployer le menu'}
            aria-expanded={desktopOpen}
            onClick={toggleDesktop}
          >
            {desktopOpen ? <ChevronLeft className="size-5" aria-hidden="true" /> : <ChevronRight className="size-5" aria-hidden="true" />}
          </Button>
        </div>
        <MenuItems collapsed={!desktopOpen} />
        <HomeLink collapsed={!desktopOpen} />
      </aside>
    );
  }

  if (!mobileOpen) return null;
  return (
    <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <aside className="flex h-full w-72 max-w-[85vw] shrink-0 flex-col border-r border-base-300 bg-base-100">
        <div className="flex items-center justify-between gap-2 border-b border-base-300 p-2">
          <div className="flex min-w-0 items-center gap-2">
            <img src="/icons/icon.svg" alt="" width="36" height="36" className="size-9 shrink-0 rounded-field" />
            <span className="truncate font-bold text-primary">Carnet de notes</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="min-w-11"
            aria-label="Fermer le menu"
            aria-expanded="true"
            onClick={closeMobile}
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </Button>
        </div>
        <MenuItems onSelect={closeMobile} />
        <HomeLink onSelect={closeMobile} />
      </aside>
      <div className="flex-1 bg-base-content/40" onClick={closeMobile} aria-hidden="true" />
    </div>
  );
}
