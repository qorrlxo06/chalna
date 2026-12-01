"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Check } from "lucide-react";
import { formatKRW, getRefillProducts, PRODUCTS } from "@/data/products";
import { CATEGORIES, type CategoryId } from "@/data/site";
import { ProductCard } from "@/components/ProductCard";
import { DiffuserRefillPicker } from "@/components/DiffuserRefillPicker";
import { useCart } from "@/context/CartContext";

function isValidCategory(val: string | null): val is CategoryId {
  return CATEGORIES.some((c) => c.id === val);
}

export function CatalogClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { addItem, openDirectCheckout } = useCart();

  const rawCategory = searchParams.get("category");
  const activeCategory: CategoryId = isValidCategory(rawCategory)
    ? rawCategory
    : "all";

  const activeCategoryMeta =
    CATEGORIES.find((c) => c.id === activeCategory) ?? CATEGORIES[0];

  const tabListRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [addedSlug, setAddedSlug] = useState<string | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  // 활성 탭 모바일 자동 중앙 스크롤 (초기 진입 & 카테고리 전환 모두 대응)
  useEffect(() => {
    const activeBtn = tabRefs.current[activeCategory];
    if (!activeBtn) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    activeBtn.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: prefersReduced ? "auto" : "smooth",
    });
  }, [activeCategory]);

  // 가로 스크롤 가능 여부 감지 → 우측 #FFFFFF 페이드 암시 제어
  useEffect(() => {
    const el = tabListRef.current;
    if (!el) return;

    const updateScrollCue = () => {
      const remaining = el.scrollWidth - el.clientWidth - el.scrollLeft;
      setCanScrollRight(remaining > 4);
    };

    updateScrollCue();
    el.addEventListener("scroll", updateScrollCue, { passive: true });
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateScrollCue)
        : null;
    ro?.observe(el);

    return () => {
      el.removeEventListener("scroll", updateScrollCue);
      ro?.disconnect();
    };
  }, [activeCategory]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const filteredProducts = useMemo(() => {
    if (activeCategory === "all") return PRODUCTS;
    if (activeCategory === "refill") return getRefillProducts();
    return PRODUCTS.filter((p) => p.category === activeCategory);
  }, [activeCategory]);

  const { optionRefills, simpleRefills } = useMemo(() => {
    const allRefills = getRefillProducts();
    return {
      optionRefills: allRefills.filter(
        (item) =>
          Boolean(item.refill.requiredTypeOptions && item.refill.requiredScentOptions)
      ),
      simpleRefills: allRefills.filter(
        (item) =>
          !(item.refill.requiredTypeOptions && item.refill.requiredScentOptions)
      ),
    };
  }, []);

  const handleSelectCategory = (id: CategoryId) => {
    if (id === "all") {
      router.push("/products", { scroll: false });
    } else {
      router.push(`/products?category=${id}`, { scroll: false });
    }
  };

  const handleSimpleRefillAdd = (item: (typeof PRODUCTS)[number]) => {
    addItem({
      key: `${item.slug}__refill`,
      productSlug: item.slug,
      productName: item.refill.refillName ?? `${item.name} 리필`,
      imageSrc: item.images.lifestyle.src,
      optionSummary: `리필 전용 (${item.refill.unit ?? ""})`,
      unitPrice: item.refill.refillPrice ?? 0,
      quantity: 1,
    });
    setAddedSlug(item.slug);
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => {
      setAddedSlug(null);
    }, 1600);
  };

  return (
    <div className="w-full bg-bg">
      {/* 상단 제목 + 6개 텍스트 탭 */}
      <section className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-10 pt-6 md:pt-8">
        <div className="flex flex-col md:flex-row md:items-baseline justify-between gap-2 pb-4">
          <h1 className="font-editorial-kr text-[27px] sm:text-[31.5px] font-normal leading-[1.38] tracking-[-0.02em] text-ink">
            {activeCategoryMeta.label}
          </h1>
          <p className="text-[15.5px] leading-[1.65] text-muted">
            {activeCategoryMeta.description}
          </p>
        </div>

        {/* 6개 텍스트 탭 바 + 우측 페이드 스크롤 암시 */}
        <div className="relative border-b border-line">
          <div
            ref={tabListRef}
            className="flex items-center gap-6 sm:gap-8 overflow-x-auto whitespace-nowrap no-scrollbar -mb-[1px] pr-8 sm:pr-0"
            role="tablist"
            aria-label="카테고리 필터"
          >
            {CATEGORIES.map((cat) => {
              const isActive = cat.id === activeCategory;
              return (
                <button
                  key={cat.id}
                  ref={(node) => {
                    tabRefs.current[cat.id] = node;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`shrink-0 min-h-[48px] px-0.5 text-[16px] ui-label border-b-2 chalna-transition cursor-pointer ${
                    isActive
                      ? "border-accent text-ink font-medium"
                      : "border-transparent text-muted hover:text-ink"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {canScrollRight && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 top-0 bottom-[1px] w-12 bg-gradient-to-l from-bg via-bg/85 to-transparent"
            />
          )}
        </div>
      </section>

      {/* 리필 스테이션 전용 안내 패널 (상단 2단 와이드 옵션 카드 + 하단 3열 등고선 그리드) */}
      {activeCategory === "refill" && (
        <section className="w-full border-b border-line bg-surface">
          <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-10 py-10 md:py-14 space-y-6">
            <div className="max-w-[62ch]">
              <h2 className="font-editorial-kr text-[22px] sm:text-[25px] font-bold text-ink">
                전용 소모품 리필 안내
              </h2>
              <p className="mt-2 text-[15.5px] leading-[1.72] text-muted">
                티백, 디퓨저 향액·오일, 108장 잡념 노트 내지, 연꽃 입체 편지지 추가 팩을
                본품 규격에 맞게 다시 채워 사용할 수 있습니다.
              </p>
            </div>

            {/* 상단 와이드 2단 분할 카드: 디퓨저 리필 (필수 옵션 피커 포함) */}
            {optionRefills.map((item) => (
              <div
                key={item.slug}
                className="border border-line bg-bg p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
              >
                <div className="lg:col-span-6 space-y-4">
                  <div className="flex items-start gap-4">
                    <Link
                      href={`/products/${item.slug}`}
                      className="shrink-0 border border-line bg-surface overflow-hidden"
                    >
                      <img
                        src={item.images.main.src}
                        alt={item.name}
                        className="h-20 w-20 sm:h-24 sm:w-24 object-cover block"
                      />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <p className="text-[14.5px] text-muted">
                        본품:{" "}
                        <Link
                          href={`/products/${item.slug}`}
                          className="inline-flex min-h-[36px] items-center underline underline-offset-4 hover:text-ink chalna-transition"
                        >
                          {item.name}
                        </Link>
                      </p>
                      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-editorial-kr text-[20px] font-bold text-ink">
                          {item.refill.refillName}
                        </h3>
                        <p className="shrink-0 text-[19.5px] font-semibold text-accent tabular-nums">
                          {formatKRW(item.refill.refillPrice ?? 0)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 border-t border-line pt-4 text-[14.5px] leading-[1.65]">
                    <div>
                      <dt className="text-muted">리필 구성</dt>
                      <dd className="text-ink mt-0.5 tabular-nums">{item.refill.unit}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">권장 교체 주기</dt>
                      <dd className="text-ink mt-0.5 tabular-nums">
                        {item.refill.recommendedCycle}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-muted">호환 안내</dt>
                      <dd className="text-muted mt-0.5">
                        {item.refill.compatibility}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="lg:col-span-6 border-t lg:border-t-0 lg:border-l border-line pt-5 lg:pt-0 lg:pl-8">
                  <DiffuserRefillPicker product={item} compact />
                </div>
              </div>
            ))}

            {/* 하단 3열 등고선 그리드: 단순 소모품 리필 3종 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {simpleRefills.map((item) => {
                const isAdded = addedSlug === item.slug;
                return (
                  <div
                    key={item.slug}
                    className="border border-line bg-bg p-6 flex flex-col justify-between gap-5 h-full"
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[14px] text-muted">
                            본품:{" "}
                            <Link
                              href={`/products/${item.slug}`}
                              className="inline-flex min-h-[36px] items-center underline underline-offset-4 hover:text-ink chalna-transition"
                            >
                              {item.name}
                            </Link>
                          </p>
                          <h3 className="mt-1 font-editorial-kr text-[20px] font-bold text-ink">
                            {item.refill.refillName}
                          </h3>
                        </div>
                        <p className="shrink-0 text-[19.5px] font-semibold text-accent tabular-nums">
                          {formatKRW(item.refill.refillPrice ?? 0)}
                        </p>
                      </div>

                      <dl className="space-y-2.5 border-t border-line pt-3.5 text-[14.5px] leading-[1.65]">
                        <div>
                          <dt className="text-muted">리필 구성</dt>
                          <dd className="text-ink mt-0.5 tabular-nums">{item.refill.unit}</dd>
                        </div>
                        <div>
                          <dt className="text-muted">권장 교체 주기</dt>
                          <dd className="text-ink mt-0.5 tabular-nums">
                            {item.refill.recommendedCycle}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted">호환 안내</dt>
                          <dd className="text-muted mt-0.5">
                            {item.refill.compatibility}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          openDirectCheckout({
                            key: `${item.slug}__refill`,
                            productSlug: item.slug,
                            productName: item.refill.refillName ?? `${item.name} 리필`,
                            imageSrc: item.images.lifestyle.src,
                            optionSummary: `리필 전용 (${item.refill.unit ?? ""})`,
                            unitPrice: item.refill.refillPrice ?? 0,
                            quantity: 1,
                          })
                        }
                        className="min-h-[48px] bg-accent px-3 text-[15px] ui-label font-medium text-bg hover:bg-accent-hover chalna-transition cursor-pointer"
                      >
                        리필 구매하기
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSimpleRefillAdd(item)}
                        className="min-h-[48px] border border-ink bg-bg px-3 text-[15px] ui-label font-medium text-ink hover:bg-ink hover:text-bg chalna-transition cursor-pointer inline-flex items-center justify-center gap-1.5"
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                            <span>담겼습니다</span>
                          </>
                        ) : (
                          <span>장바구니 담기</span>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 상품 목록 그리드 */}
      <section className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-10 pt-6 pb-14 md:pt-8 md:pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12 items-stretch">
          {filteredProducts.map((product, idx) => (
            <ProductCard
              key={product.slug}
              product={product}
              showRefill={activeCategory !== "all"}
              showRefillMeta={activeCategory === "refill"}
              priority={idx < 3}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
