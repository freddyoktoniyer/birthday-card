"use client";

import { AnimatePresence, domAnimation, LazyMotion, m, useReducedMotion } from "framer-motion";
import { useRef, useState } from "react";

const EASE = [0.76, 0, 0.24, 1] as const;

/**
 * Sampul undangan. Saat dibuka, isinya memudar lalu dua daun kartu bergeser seperti
 * lipatan kartu (total ±1 detik) dan isi undangan di baliknya terlihat.
 */
export function Opening({ cover, children }: { cover: React.ReactNode; children: React.ReactNode }) {
  const [opened, setOpened] = useState(false);
  const reduced = useReducedMotion();
  const content = useRef<HTMLDivElement>(null);

  function open() {
    setOpened(true);
    requestAnimationFrame(() => content.current?.focus({ preventScroll: true }));
  }

  return (
    <LazyMotion features={domAnimation} strict>
      <div
        ref={content}
        tabIndex={-1}
        inert={!opened}
        className={opened ? "outline-none" : "h-svh overflow-hidden outline-none"}
      >
        {children}
      </div>
      <AnimatePresence>
        {!opened && (
          <m.div
            key="cover"
            className="fixed inset-0 z-50 overflow-hidden"
            exit={{ opacity: reduced ? 0 : 1 }}
            transition={{ duration: reduced ? 0.15 : 1 }}
          >
            {(["-100%", "100%"] as const).map((x) => (
              <m.div
                key={x}
                aria-hidden="true"
                className={`paper absolute inset-y-0 w-[calc(50%+1px)] ${
                  x === "-100%" ? "left-0 border-r border-gold/60" : "right-0 border-l border-gold/60"
                }`}
                exit={reduced ? undefined : { x }}
                transition={{ duration: 0.75, delay: 0.2, ease: EASE }}
              />
            ))}
            <m.div
              className="paper absolute inset-0 overflow-y-auto"
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <div className="flex min-h-full flex-col p-4 sm:p-6">
                <div className="card-frame flex flex-1 flex-col items-center justify-center px-5 py-6 text-center">
                  {cover}
                  <button
                    type="button"
                    onClick={open}
                    className="mt-[min(2rem,3svh)] min-h-14 shrink-0 rounded-full bg-charcoal px-10 text-lg font-bold text-white outline-offset-4 transition-colors hover:bg-black focus-visible:outline-2 focus-visible:outline-gold"
                  >
                    Buka Undangan
                  </button>
                </div>
              </div>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
    </LazyMotion>
  );
}
