import { parseApiTime } from '../../utils/apiTime';
import { formatActivityDate, groupLogsByDate } from '../../components/Activity/activityUtils';

// The first two cases can only fail on a computer that is not in UTC itself.
describe('times from the API', () => {
  it.each([
    ['2026-01-01T20:06:31.123456', '2026-01-01T20:06:31.123Z'],
    ['2026-01-01T20:06:31', '2026-01-01T20:06:31.000Z'],
    ['2026-01-01T20:06:31Z', '2026-01-01T20:06:31.000Z'],
    ['2026-01-01T20:06:31+05:30', '2026-01-01T14:36:31.000Z'],
    ['2026-01-01', '2026-01-01T00:00:00.000Z'],
  ])('%s is %s', (sent, meant) => {
    expect(parseApiTime(sent).toISOString()).toBe(meant);
  });

  it('the activity list shows them in local time', () => {
    const local = new Date('2026-01-01T20:06:31Z');
    expect(formatActivityDate('2026-01-01T20:06:31')).toBe(local.toLocaleString());
    expect(groupLogsByDate([{ created_at: '2026-01-01T20:06:31' }])[0][0]).toBe(local.toLocaleDateString());
    expect(formatActivityDate(null)).toBe('—');
  });
});
