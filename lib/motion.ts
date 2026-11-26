// Motion tokens. Springs, not durations: a spring keeps its velocity when it's interrupted, so a
// hover that ends halfway or a live re-rank mid-flight carries on smoothly instead of restarting.
// Critically damped (no bounce) for everything except things the pointer moves directly.
import type { Transition, Variants } from "motion/react";

/** Things arriving on screen: cards, sections. */
export const enter: Transition = { type: "spring", duration: 0.7, bounce: 0 };
/** Things the pointer moves: hover lifts, the sliding pill. */
export const snappy: Transition = { type: "spring", stiffness: 520, damping: 38, mass: 0.8 };
/** Layout changes (a live re-rank swaps cards). */
export const settle: Transition = { type: "spring", duration: 0.6, bounce: 0.08 };

/** A parent that reveals its children one after another when it scrolls into view. */
export const stagger = (gap = 0.08, delay = 0): Variants => ({
  hidden: {},
  shown: { transition: { staggerChildren: gap, delayChildren: delay } },
});

/** Rise, fade and un-blur. Under reduced motion the rise is dropped and only the fade remains. */
export const rise: Variants = {
  hidden: { opacity: 0, y: 14, filter: "blur(4px)" },
  shown: { opacity: 1, y: 0, filter: "blur(0px)", transition: enter },
};

/** Viewport options for one-time reveals. */
export const onceInView = { once: true, margin: "0px 0px -12% 0px" } as const;
