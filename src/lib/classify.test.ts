import { describe, expect, it } from 'vitest';
import { classify, isLead } from './classify';

describe('сортировщик входящих', () => {
  it('заявка на банкет: мероприятие + дата + гости', () => {
    const v = classify('Здравствуйте! Хотим свадьбу 20 июня на 250 человек, сколько стоит большой зал?');
    expect(v.category).toBe('lead_banquet');
    expect(v.confidence).toBeGreaterThanOrEqual(80);
    expect(isLead(v.category)).toBe(true);
  });
  it('заявка с числом гостей и датой без слова «свадьба»: банкет', () => {
    expect(classify('на 15.07 нужен зал на 120 гостей, банкет, подскажите цену').category).toBe('lead_banquet');
  });
  it('бронь стола в рестобаре', () => {
    expect(classify('Добрый вечер, можно забронировать стол на 4 человека в рестобаре на 20.12?').category).toBe('lead_resto');
  });
  it('реклама и ссылки — спам', () => {
    expect(classify('Заработок без вложений! Подписывайся https://t.me/xxx').category).toBe('spam');
  });
  it('про действующий договор — действующий клиент', () => {
    expect(classify('Здравствуйте, по договору хотим перенести дату, аванс уже оплатили').category).toBe('existing');
  });
  it('общий вопрос про меню и цены — вопрос, не лид', () => {
    const v = classify('Какое у вас меню?');
    expect(v.category).toBe('question');
    expect(isLead(v.category)).toBe(false);
  });
  it('приветствие и пустое не ломают, уверенность низкая', () => {
    expect(classify('Здравствуйте').confidence).toBeLessThan(60);
    expect(classify('').category).toBe('other');
    expect(classify('👍').category).toBe('other');
  });
});
