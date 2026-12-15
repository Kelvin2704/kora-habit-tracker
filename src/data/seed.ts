import { AppState, Habit, LogsByDate } from '../types/habit';
import { addDays, getToday, toDateKey } from '../utils/dates';

export function createSampleState(): AppState {
  const today = getToday();
  const todayKey = toDateKey(today);

  const habits: Habit[] = [
    {
      id: 'h1',
      name: 'Drink Water',
      icon: 'droplets',
      color: 'sky',
      type: 'counter',
      target: 4,
      unit: 'glasses',
      timeOfDay: 'Anytime',
      time: '00:00',
      duration: 5,
      note: 'Stay hydrated throughout the day.',
      days: [0, 1, 2, 3, 4, 5, 6],
    },
    {
      id: 'h2',
      name: '10-Min Meditation',
      icon: 'sparkles',
      color: 'teal',
      type: 'checkin',
      target: 1,
      unit: 'session',
      timeOfDay: 'Morning',
      time: '07:30',
      duration: 10,
      note: 'Quiet breathwork to set calm focus for the day.',
      days: [0, 1, 2, 3, 4, 5, 6],
    },
    {
      id: 'h3',
      name: 'Focused Deep Work',
      icon: 'zap',
      color: 'amber',
      type: 'counter',
      target: 2,
      unit: 'sessions',
      timeOfDay: 'Afternoon',
      time: '14:00',
      duration: 50,
      note: 'Phone on Do Not Disturb, single-tasking only.',
      days: [1, 2, 3, 4, 5],
    },
    {
      id: 'h4',
      name: 'Afternoon Walk',
      icon: 'footprints',
      color: 'emerald',
      type: 'checkin',
      target: 1,
      unit: 'walk',
      timeOfDay: 'Afternoon',
      time: '17:30',
      duration: 20,
      note: 'Step outside for sunlight and fresh air.',
      days: [0, 1, 2, 3, 4, 5, 6],
    },
    {
      id: 'h5',
      name: 'Read Before Bed',
      icon: 'book-open',
      color: 'lavender',
      type: 'counter',
      target: 20,
      unit: 'pages',
      timeOfDay: 'Evening',
      time: '21:30',
      duration: 25,
      note: 'Wind down without screens 30 mins before sleep.',
      days: [0, 1, 2, 3, 4, 5, 6],
    },
  ];

  const logs: LogsByDate = {};
  for (let i = 29; i >= 1; i--) {
    const d = addDays(today, -i);
    const key = toDateKey(d);
    const dow = d.getDay();
    logs[key] = {};

    habits.forEach((h, idx) => {
      if (!h.days.includes(dow)) return;
      const seed = ((i * 17 + idx * 31) % 100) / 100;

      if (i <= 6) {
        if (i === 3 && idx === 3) {
          logs[key][h.id] = { value: 0, skipped: true };
        } else {
          logs[key][h.id] = { value: h.target, skipped: false };
        }
        return;
      }

      if (seed < 0.76) {
        logs[key][h.id] = { value: h.target, skipped: false };
      } else if (seed < 0.84) {
        logs[key][h.id] = { value: 0, skipped: true };
      } else if (h.type === 'counter' && seed < 0.93) {
        logs[key][h.id] = { value: Math.max(1, Math.floor(h.target / 2)), skipped: false };
      } else {
        logs[key][h.id] = { value: 0, skipped: false };
      }
    });
  }

  logs[todayKey] = {
    h1: { value: 4, skipped: false },
    h2: { value: 1, skipped: false },
    h3: { value: 1, skipped: false },
    h4: { value: 0, skipped: false },
    h5: { value: 0, skipped: false },
  };

  return {
    habits,
    logs,
    settings: {
      darkMode: false,
      hapticsEnabled: true,
      reminderTime: '08:30',
      language: 'vi',
    },
  };
}
