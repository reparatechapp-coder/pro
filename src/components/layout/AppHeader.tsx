import { ReparaTechAppBrand } from '../brand/ReparaTechAppBrand';
import { GlobalSearch } from './GlobalSearch';
import { SystemStatus } from './SystemStatus';
import { HeaderBranch } from './HeaderBranch';

interface AppHeaderProps {
  onOpenNav: () => void;
}

/** Header unificado a ancho completo — logo, buscador y estado en una sola franja. */
export function AppHeader({ onOpenNav }: AppHeaderProps) {
  return (
    <header className="cc-header-band" aria-label="Cabecera">
      <div className="cc-header-band__inner">
        <button
          type="button"
          className="cc-burger"
          onClick={onOpenNav}
          aria-label="Abrir navegación"
        >
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M3 5.5h14M3 10h14M3 14.5h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>

        <div className="cc-header-band__brand">
          <ReparaTechAppBrand layout="header" className="hdr-app-brand shrink-0" />
        </div>

        <div className="cc-header-band__search">
          <GlobalSearch />
        </div>

        <div className="cc-header-band__meta">
          <SystemStatus />
          <div className="cc-header-band__sep hidden lg:block" aria-hidden="true" />
          <HeaderBranch />
        </div>
      </div>
    </header>
  );
}
