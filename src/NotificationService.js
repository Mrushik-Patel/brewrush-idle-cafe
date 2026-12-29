// Modular Local Notification Service for BrewRush V4.
// Web uses development mock scheduling (browser JS timers cannot deliver after tab close).
// On native Android, swap _scheduleNative with Capacitor LocalNotifications plugin.

export class NotificationService {
  constructor() {
    this.isNative = typeof window !== 'undefined' && !!window.Capacitor?.isNativePlatform?.();
    this.maxPerDay = 3;
    this.scheduled = [];
  }

  getPlan(settings = {}) {
    if (settings.notifications === false) return [];
    const reminders = [
      {
        id: 'offline_2h',
        delaySec: 2 * 3600,
        title: 'BrewRush Cafe',
        body: 'Your cafe is making money! Come back and collect your earnings.',
      },
      {
        id: 'offline_5h',
        delaySec: 5 * 3600,
        title: 'Cafe Earnings Waiting',
        body: 'Your cafe earnings are waiting! Return to BrewRush for your bonus.',
      },
      {
        id: 'offline_full',
        delaySec: 8 * 3600,
        title: 'Storage Full!',
        body: 'Your cafe cash storage is full! Collect your earnings to keep growing.',
      },
    ];
    return reminders.slice(0, this.maxPerDay);
  }

  scheduleForBackground(settings = {}) {
    this.cancelAll();
    const plan = this.getPlan(settings);
    this.scheduled = plan.map((item) => ({
      ...item,
      fireAt: Date.now() + item.delaySec * 1000,
      mock: !this.isNative,
    }));
    return this.scheduled;
  }

  cancelAll() {
    this.scheduled = [];
  }
}
