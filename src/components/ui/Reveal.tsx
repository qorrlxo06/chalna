"use client";

import type { ReactNode } from "react";

interface RevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * 콘텐츠 가시성을 해치지 않는 안전한 래퍼.
 * (IntersectionObserver 지연으로 인한 빈 화면 노출을 방지하기 위해 항상 즉시 가시 상태 유지)
 */
export function Reveal({ children, className = "" }: RevealProps) {
  return <div className={className}>{children}</div>;
}
