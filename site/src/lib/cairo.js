// What time it is where the cat lives, wherever you are.
export function cairo() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date(Date.now()));
  const get = (type) => parts.find((p) => p.type === type).value;
  const hour = Number(get('hour'));
  return {
    clock: `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`,
    part: hour < 6 ? 'night' : hour < 11 ? 'morning' : hour < 18 ? 'day' : 'evening',
    weekend: ['Fri', 'Sat'].includes(get('weekday')),
  };
}
