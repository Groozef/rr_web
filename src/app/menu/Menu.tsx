'use client';

import { Header, FloatingContact, Footer } from '@/components/Chrome';
import { T } from '@/components/ctx';
import { ExtrasBlock, SetCards } from '@/components/HomeClient';
import { Shell } from '@/modules/configurator/Shell';

export function Menu() {
  return (
    <div className="page-pad">
      <Header cta={false} />

      <section className="wrap" style={{ paddingTop: 32 }}>
        <h1 className="h2" style={{ fontSize: 40 }}><T ru="Меню и цены" kk="Мәзір және бағалар" /></h1>
        <p className="muted" style={{ marginTop: 8 }}>
          <T ru="Цена за гостя, в меню указан полный состав. Выберите меню: расчёт справа обновится сразу." kk="Бағасы қонаққа, мәзірдің толық құрамы көрсетілген. Мәзірді таңдаңыз: есеп бірден жаңарады." />
        </p>
      </section>

      <div className="wrap">
        <Shell>
          <section className="section-sm">
            <SetCards compact={false} />
          </section>

          <section className="section">
            <h2 className="h2 sec-head" style={{ fontSize: 28 }}><T ru="Дополнительно" kk="Қосымша" /></h2>
            <ExtrasBlock />
          </section>

          <section className="section" style={{ paddingBottom: 40 }}>
            <h2 className="h2 sec-head" style={{ fontSize: 28 }}><T ru="Запрещается" kk="Тыйым салынады" /></h2>
            <div className="card know">
              <ul>
                <li>Категорически запрещается приносить в зал любые салаты, закуски или горячие блюда.</li>
                <li>Размещение за одним столом — не более 12 персон.</li>
                <li>За бой или износ посуды взимается компенсация в размере 30 000 ₸.</li>
                <li>Внесённый залог за бронь банкета возврату не подлежит.</li>
                <li>Контроль за мероприятием осуществляется максимум двумя представителями со стороны гостей.</li>
              </ul>
            </div>
          </section>
        </Shell>
      </div>

      <Footer />
      <FloatingContact />
    </div>
  );
}
