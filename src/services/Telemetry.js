/**
 * V3-G Local-only Error Ring Buffer & Pattern Lethality Telemetry.
 * Zero data leaves the device unless the user explicitly copies a debug report.
 */
export class LocalTelemetry {
  constructor(maxErrors = 25) {
    this.maxErrors = maxErrors;
    this.errors = [];
    this.lethality = new Map();
  }

  recordError(message, source = 'runtime') {
    this.errors.push({
      ts: new Date().toISOString(),
      source,
      message: String(message).slice(0, 240),
    });
    if (this.errors.length > this.maxErrors) this.errors.shift();
  }

  recordLethality(patternId, cause) {
    const key = `${patternId || 'unknown'}:${cause || 'crash'}`;
    this.lethality.set(key, (this.lethality.get(key) || 0) + 1);
  }

  getTopLethalPatterns(limit = 10) {
    return Array.from(this.lethality.entries())
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }

  buildDebugReport(meta = {}) {
    return JSON.stringify(
      {
        app: 'Cluck Rush: Chick Escape V3',
        timestamp: new Date().toISOString(),
        ...meta,
        recentErrors: this.errors,
        topLethalPatterns: this.getTopLethalPatterns(5),
      },
      null,
      2
    );
  }
}
