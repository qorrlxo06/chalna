"use client";

import { useEffect, useRef, useState } from "react";

export interface UseRevealOptions {
  threshold?: number;
  rootMargin?: string;
  once?: boolean;
}

/**
 * 스크롤 시 뷰포트 하단에서 진입하는 요소에 절제된 페이드인을 적용하는 훅.
 * - SSR 및 초기 뷰포트 내부 요소는 가림 없이 즉시 표시합니다.
 * - prefers-reduced-motion 사용자는 공간 이동 없이 즉시 표시합니다.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>(
  options: UseRevealOptions = {}
) {
  const { threshold = 0.06, rootMargin = "0px 0px -24px 0px", once = true } = options;
  const ref = useRef<T | null>(null);
  const [state, setState] = useState<"idle" | "pending" | "visible">("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      setState("visible");
      return;
    }

    // 이미 초기 뷰포트 안에 있는 요소는 깜빡임 없이 즉시 표시
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      setState("visible");
      return;
    }

    setState("pending");

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setState("visible");
            if (once) {
              observer.unobserve(entry.target);
            }
          } else if (!once) {
            setState("pending");
          }
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, rootMargin, once]);

  return { ref, isPending: state === "pending", isVisible: state !== "pending" };
}
