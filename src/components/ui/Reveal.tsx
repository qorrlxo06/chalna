"use client";

import type { CSSProperties, ReactNode } from "react";
import { useReveal } from "@/hooks/useReveal";

interface RevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * 최상단 히어로를 제외한 하위 섹션·카드 블록용 절제된 스크롤 페이드인 래퍼.
 * 기본 렌더링(SSR·JS 미실행) 상태에서는 항상 보이며, 뷰포트 밖 요소만 진입 시 부드럽게 나타납니다.
 */
export function Reveal({ children, className = "", delayMs = 0 }: RevealProps) {
  const { ref, isPending } = useReveal<HTMLDivElement>();
  const cappedDelay = Math.min(Math.max(0, delayMs), 240);

  const style: CSSProperties = isPending
    ? {
        opacity: 0,
        transform: "translateY(14px)",
        transition:
          "opacity 0.85s cubic-bezier(0.22, 1, 0.36, 1), transform 0.85s cubic-bezier(0.22, 1, 0.36, 1)",
        transitionDelay: cappedDelay ? `${cappedDelay}ms` : undefined,
      }
    : {
        opacity: 1,
        transform: "translateY(0)",
        transition:
          "opacity 0.85s cubic-bezier(0.22, 1, 0.36, 1), transform 0.85s cubic-bezier(0.22, 1, 0.36, 1)",
        transitionDelay: cappedDelay ? `${cappedDelay}ms` : undefined,
      };

  return (
    <div ref={ref} style={style} className={className}>
      {children}
    </div>
  );
}
