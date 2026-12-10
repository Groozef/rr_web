'use client';

import { useEffect, useState } from 'react';
import type { Catalog } from '@/lib/types';
import { AdminCtx, CatalogCtx, LangCtx, SiteCtx, type Lang } from './ctx';
import type { SiteSettings } from '@/lib/site';
import { CartProvider } from '@/modules/configurator/store';

export { T, useCatalog, useLang, useTr, useData, useSite } from './ctx';
export { useCart } from '@/modules/configurator/store';

export function Providers({ catalog, site, admin, children }: { catalog: Catalog; site: SiteSettings; admin: { actor: string } | null; children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('ru');

  useEffect(() => {
    try {
      const l = localStorage.getItem('rr_lang');
      if (l === 'kk' || l === 'ru' || l === 'en') setLangState(l);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (l: Lang) => {
    setLangState(l);
    try { localStorage.setItem('rr_lang', l); } catch {}
  };

  return (
    <LangCtx.Provider value={{ lang, setLang }}>
      <CatalogCtx.Provider value={catalog}>
        <SiteCtx.Provider value={site}>
          <AdminCtx.Provider value={admin}>
            <CartProvider>{children}</CartProvider>
          </AdminCtx.Provider>
        </SiteCtx.Provider>
      </CatalogCtx.Provider>
    </LangCtx.Provider>
  );
}
