import { CONFIG } from './config';

/** Сумма предоплаты от итога расчёта: процент из конфига, округление вверх до roundTo. */
export function prepaymentAmount(total: number) {
  const { percent, roundTo } = CONFIG.prepayment;
  if (total <= 0) return 0;
  return Math.min(total, Math.ceil((total * percent) / 100 / roundTo) * roundTo);
}
