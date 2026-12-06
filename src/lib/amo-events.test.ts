import { describe, expect, it } from 'vitest';
import { parseStageEvents, stageLabel } from './amo-events';

describe('веб-хук amoCRM', () => {
  it('достаёт сделки и этапы из form-urlencoded', () => {
    const p = new URLSearchParams('leads[status][0][id]=123&leads[status][0][status_id]=456&leads[status][0][pipeline_id]=7&leads[status][1][id]=124&leads[status][1][status_id]=142&account[subdomain]=x');
    expect(parseStageEvents(p)).toEqual([{ leadId: '123', statusId: '456' }, { leadId: '124', statusId: '142' }]);
  });
  it('мусор и неполные события игнорируются', () => {
    expect(parseStageEvents(new URLSearchParams('leads[status][0][id]=abc&leads[status][0][status_id]=1'))).toEqual([]);
    expect(parseStageEvents(new URLSearchParams('foo=bar'))).toEqual([]);
  });
  it('название этапа из настройки или номер', () => {
    expect(stageLabel('142', '{"142":"Успешно"}')).toBe('Успешно');
    expect(stageLabel('9', '{"142":"Успешно"}')).toBe('этап 9');
    expect(stageLabel('9', 'не json')).toBe('этап 9');
  });
});
