import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FormWizard } from '@/components/linkview/FormWizard';
import { db } from '@/server/db';
import { isAdmin } from '@/server/admin';
import { leadToSelection } from '@/server/leadform';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Анкета за клиента — Royal Rose', robots: { index: false, follow: false } };

// Менеджер заполняет анкету вместе с клиентом на консультации
export default async function AdminForm({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) notFound();
  const { id } = await params;
  const lead = await db.lead.findUnique({ where: { id } });
  if (!lead) notFound();
  return <FormWizard mode="admin" leadId={id} initial={leadToSelection(lead)} contact={{ name: lead.name, phone: lead.phone }} via={lead.contactVia ?? 'whatsapp'} />;
}
