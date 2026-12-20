import "@testing-library/jest-dom/vitest";

// jsdom has no IntersectionObserver, which Motion needs for scroll reveals.
class NoIntersections implements IntersectionObserver {
  readonly root = null;
  readonly rootMargin = "";
  readonly scrollMargin = "";
  readonly thresholds = [];
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
globalThis.IntersectionObserver ??= NoIntersections;
