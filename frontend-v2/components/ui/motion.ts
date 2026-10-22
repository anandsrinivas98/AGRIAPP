/**
 * Motion Engineering Utilities (Emil Kowalski Philosophy)
 * Natural physical springs, tactile feedback, and interruptible state transitions.
 */

export const springGentle = {
  type: "spring" as const,
  stiffness: 240,
  damping: 24,
};

export const springSnappy = {
  type: "spring" as const,
  stiffness: 380,
  damping: 28,
};

export const springTactile = {
  type: "spring" as const,
  stiffness: 500,
  damping: 30,
};

export const easeOutExpo = [0.16, 1, 0.3, 1];

export const fadeInUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.08,
      duration: 0.5,
      ease: easeOutExpo,
    },
  }),
};

export const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.09,
      delayChildren: 0.05,
    },
  },
};
