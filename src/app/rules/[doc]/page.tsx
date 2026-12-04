import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Footer, Header } from '@/components/Chrome';
import { DOCS, docBySlug } from '@/lib/docs';

export const dynamicParams = false;
export const generateStaticParams = () => DOCS.map((d) => ({ doc: d.slug }));

export async function generateMetadata({ params }: { params: Promise<{ doc: string }> }): Promise<Metadata> {
  const d = docBySlug((await params).doc);
  return { title: d ? `${d.title} — Royal Rose` : 'Документ' };
}

export default async function DocPage({ params }: { params: Promise<{ doc: string }> }) {
  const doc = docBySlug((await params).doc);
  if (!doc) notFound();

  return (
    <div>
      <Header cta={false} />
      <main className="wrap legal" lang={doc.lang}>
        <nav className="legal-nav" aria-label="Документы">
          {DOCS.map((d) => (
            <Link key={d.slug} href={`/rules/${d.slug}`} aria-current={d.slug === doc.slug ? 'page' : undefined}>{d.title}</Link>
          ))}
        </nav>
        <article>
          <h1>{doc.title}</h1>
          {doc.subtitle && <p className="legal-meta">{doc.subtitle}</p>}
          {doc.draft && <p className="legal-draft">Черновик документа: реквизиты оператора и часть условий ещё уточняются, места помечены в [квадратных скобках].</p>}
          {doc.sections.map((s, i) => (
            <section key={i}>
              {s.h && <h2>{s.h}</h2>}
              {s.p.map((t, j) => <p key={j}>{t}</p>)}
            </section>
          ))}
        </article>
      </main>
      <Footer />
    </div>
  );
}
