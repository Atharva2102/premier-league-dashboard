"use client";

import { motion } from "motion/react";

/**
 * Fades and lifts a card into place the first time it scrolls into view. `index` staggers siblings;
 * it wraps around so cards far down a long grid do not wait on the ones above them.
 * Reduced-motion users get the fade only (see MotionConfig in providers.tsx).
 */
export function Reveal({ index = 0, className, children }: { index?: number; className?: string; children: React.ReactNode }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -24px 0px" }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1], delay: (index % 8) * 0.04 }}
    >
      {children}
    </motion.div>
  );
}
