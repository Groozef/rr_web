import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Footer, Header } from '@/components/Chrome';
import { CONFIG } from '@/lib/config';
import { LEGAL, legalBySlug } from '@/lib/legal';

export const dynamicParams = false;
export const generateStaticParams = () => LEGAL.map((d) => ({ doc: d.slug }));

export async function generateMetadata({ params }: { params: Promise<{ doc: string }> }): Promise<Metadata> {
  const d = legalBySlug((await params).doc);
  return { title: d ? `${d.title} — Royal Rose` : 'Документ' };
}

export default async function LegalPage({ params }: { params: Promise<{ doc: string }> }) {
  const doc = legalBySlug((await params).doc);
  if (!doc) notFound();

  return (
    <div>
      <Header cta={false} />
      <main className="wrap legal">
        <nav className="legal-nav" aria-label="Документы">
          {LEGAL.map((d) => (
            <Link key={d.slug} href={`/legal/${d.slug}`} aria-current={d.slug === doc.slug ? 'page' : undefined}>{d.title}</Link>
          ))}
        </nav>
        <article>
          <h1>{doc.title}</h1>
          {CONFIG.legal.isDraft && (
            <p className="legal-draft">Черновик документа: данные юридического лица и часть условий ещё уточняются. Места, которые нужно заполнить, помечены в [квадратных скобках].</p>
          )}
          {doc.sections.map((s) => (
            <section key={s.h}>
              <h2>{s.h}</h2>
              {s.p.map((t, i) => <p key={i}>{t}</p>)}
            </section>
          ))}
        </article>
      </main>
      <Footer />
    </div>
  );
}
