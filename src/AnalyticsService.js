// Modular Analytics Service for BrewRush V4.
// Logs events cleanly in development mode; ready for Firebase Analytics / GA4 in production.

export class AnalyticsService {
  constructor() {
    this.enabled = true;
    this.events = [];
  }

  track(name, params = {}) {
    if (!this.enabled) return;
    const entry = {
      name,
      params,
      ts: Date.now(),
    };
    this.events.push(entry);
    if (this.events.length > 200) this.events.shift();
    if (typeof console !== 'undefined' && console.debug) {
      console.debug(`[BrewRush Analytics] ${name}`, params);
    }
  }
}
