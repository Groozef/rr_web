import Link from 'next/link';
import { Header, FloatingContact, Footer } from '@/components/Chrome';
import { T } from '@/components/ctx';

/** Каркас отдельной страницы раздела: шапка, содержимое, ссылка «К расчёту», подвал. */
export function SubPage({ children, cta = true }: { children: React.ReactNode; cta?: boolean }) {
  return (
    <div className="page-pad">
      <Header />
      <div className="wrap subpage">{children}</div>
      {cta && (
        <div className="wrap" style={{ paddingTop: 28, paddingBottom: 40 }}>
          <Link href="/" className="btn"><T ru="Рассчитать банкет" kk="Банкетті есептеу" /></Link>
        </div>
      )}
      <Footer />
      <FloatingContact />
    </div>
  );
}
