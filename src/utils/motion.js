import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };

export function isLowPower() {
  return (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4)
    || (navigator.deviceMemory > 0 && navigator.deviceMemory <= 4)
    || Boolean(navigator.connection?.saveData);
}

export function allowsMotion() {
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

let refreshTimer;
// A catalog can finish many images in a single frame. Refresh once after the burst.
export function refreshMotion() {
  window.clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 120);
}
