'use client';

import { useReportWebVitals } from 'next/web-vitals';

export const WEB_VITALS_BUDGETS = {
  LCP: 2500, // Largest Contentful Paint (ms)
  INP: 200, // Interaction to Next Paint (ms)
  CLS: 0.1, // Cumulative Layout Shift (unitless)
  FCP: 1800, // First Contentful Paint (ms)
  TTFB: 800, // Time to First Byte (ms)
} as const;

type BudgetKey = keyof typeof WEB_VITALS_BUDGETS;

declare global {
  interface Window {
    __DEVTRACK_WEB_VITALS__?: Record<
      string,
      { value: number; budget?: number; withinBudget: boolean; rating: string }
    >;
  }
}

export function WebVitalsReporter() {
  useReportWebVitals((metric) => {
    const key = metric.name as BudgetKey;
    const budget = WEB_VITALS_BUDGETS[key];
    const withinBudget = budget !== undefined ? metric.value <= budget : true;

    if (typeof window !== 'undefined') {
      window.__DEVTRACK_WEB_VITALS__ = window.__DEVTRACK_WEB_VITALS__ ?? {};
      window.__DEVTRACK_WEB_VITALS__[metric.name] = {
        value: Math.round(metric.value * 1000) / 1000,
        budget,
        withinBudget,
        rating: metric.rating,
      };
    }

    if (process.env.NODE_ENV === 'development' && !withinBudget) {
      console.warn(
        `[WebVitals Budget Breach] ${metric.name}=${metric.value.toFixed(2)} exceeded budget ${budget}`,
      );
    }
  });

  return null;
}
