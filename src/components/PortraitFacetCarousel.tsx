import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Code2, GraduationCap, Lightbulb, Palette } from 'lucide-react';
import { isSafeHttpUrl } from '../services/portfolioService';
import type { CarouselPhotoItem } from '../types/portfolio';

interface PortraitFacetCarouselProps {
  photos?: CarouselPhotoItem[];
  activePhotoUrl?: string;
  activePhotoAlt?: string;
  activePhotoFocus?: string;
  displayName: string;
}

interface SlideItem {
  id: string;
  title: string;
  subtitle: string;
  url?: string;
  altText: string;
  focalPoint: string;
  icon?: React.ComponentType<{ className?: string }>;
}

const DEFAULT_FACETS: SlideItem[] = [
  {
    id: 'facet-frontend',
    title: 'Front-End Developer',
    subtitle: 'HTML5 · CSS3 · JavaScript',
    altText: 'Adeniran Samuel — Front-End Developer',
    focalPoint: '50% 20%',
    icon: Code2,
  },
  {
    id: 'facet-cs',
    title: 'B.Sc. Computer Science',
    subtitle: 'ESTAM University, Cotonou',
    altText: 'Adeniran Samuel — Computer Science Graduate',
    focalPoint: '50% 20%',
    icon: GraduationCap,
  },
  {
    id: 'facet-design',
    title: 'Graphic Designer',
    subtitle: 'Digital Branding & UI Clarity',
    altText: 'Adeniran Samuel — Graphic Designer',
    focalPoint: '50% 20%',
    icon: Palette,
  },
  {
    id: 'facet-problem',
    title: 'Problem Solver',
    subtitle: 'Communication & Teamwork',
    altText: 'Adeniran Samuel — Problem Solver',
    focalPoint: '50% 20%',
    icon: Lightbulb,
  },
];

export function PortraitFacetCarousel({
  photos,
  activePhotoUrl,
  activePhotoAlt,
  activePhotoFocus = '50% 20%',
  displayName,
}: PortraitFacetCarouselProps) {
  const slides = useMemo<SlideItem[]>(() => {
    const validCarousel = (photos || []).filter((p) => Boolean(p.url) && isSafeHttpUrl(p.url));
    if (validCarousel.length > 0) {
      return validCarousel.map((p, idx) => ({
        id: p.id || `carousel-${idx}`,
        title: p.title || displayName,
        subtitle: `Portrait 0${idx + 1}`,
        url: p.url,
        altText: p.altText || `${displayName} portrait ${idx + 1}`,
        focalPoint: p.focalPoint || '50% 20%',
      }));
    }

    if (activePhotoUrl && isSafeHttpUrl(activePhotoUrl)) {
      return [
        {
          id: 'active-primary',
          title: displayName,
          subtitle: 'Front-End Web Developer',
          url: activePhotoUrl,
          altText: activePhotoAlt || `${displayName} portrait`,
          focalPoint: activePhotoFocus,
        },
        ...DEFAULT_FACETS.slice(1, 3),
      ];
    }

    return DEFAULT_FACETS;
  }, [photos, activePhotoUrl, activePhotoAlt, activePhotoFocus, displayName]);

  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = activeIndex >= slides.length ? 0 : activeIndex;
  const pointerStartX = useRef<number | null>(null);

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartX.current === null) return;
    const dx = e.clientX - pointerStartX.current;
    pointerStartX.current = null;
    if (Math.abs(dx) > 40) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const getOffset = (idx: number) => {
    const total = slides.length;
    let diff = idx - safeIndex;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  const currentSlide = slides[safeIndex];

  return (
    <div className="w-full flex flex-col items-center gap-5 select-none">
      {/* Depth-Stepped Portrait Showcase Stage */}
      <div
        className="relative w-full h-[360px] sm:h-[420px] flex items-center justify-center overflow-hidden touch-pan-y"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        role="region"
        aria-roledescription="carousel"
        aria-label="Portrait showcase"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') goPrev();
          if (e.key === 'ArrowRight') goNext();
        }}
      >
        {/* Subtle circular floor shadow matching standing depth */}
        <div
          className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 w-[70%] h-10 rounded-full opacity-50"
          style={{
            background: 'radial-gradient(ellipse at center, rgba(56, 189, 248, 0.25) 0%, rgba(7, 20, 38, 0) 72%)',
          }}
          aria-hidden="true"
        />

        {slides.map((slide, idx) => {
          const offset = getOffset(idx);
          const absOffset = Math.abs(offset);
          if (absOffset > 2 && slides.length > 3) return null;

          const isActive = offset === 0;
          const translateX = offset * 128;
          const scale = isActive ? 1 : absOffset === 1 ? 0.8 : 0.64;
          const opacity = isActive ? 1 : absOffset === 1 ? 0.5 : 0.24;
          const zIndex = isActive ? 30 : absOffset === 1 ? 20 : 10;
          const Icon = slide.icon;

          return (
            <motion.button
              key={slide.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              animate={{
                x: translateX,
                scale,
                opacity,
                zIndex,
              }}
              transition={{ type: 'spring', stiffness: 260, damping: 26 }}
              aria-label={isActive ? `${slide.title} (active)` : `Show ${slide.title}`}
              className={`absolute w-[225px] sm:w-[258px] aspect-[3/4] rounded-3xl overflow-hidden border text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
                isActive
                  ? 'border-[#38BDF8]/55 shadow-2xl shadow-[#030A14]/80'
                  : 'border-[#38BDF8]/18 cursor-pointer hover:border-[#38BDF8]/40'
              }`}
              style={{ zIndex }}
            >
              {slide.url ? (
                <div className="relative w-full h-full bg-[#0A1B33]">
                  <img
                    src={slide.url}
                    alt={slide.altText}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    style={{ objectPosition: slide.focalPoint }}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#071426]/95 via-[#071426]/55 to-transparent p-4 pt-10">
                    <p className="font-display text-sm font-bold text-[#F0F6FC] truncate">
                      {slide.title}
                    </p>
                    <p className="text-[11px] font-mono-tabular text-[#7DD3FC] truncate">
                      {slide.subtitle}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="relative w-full h-full bg-gradient-to-b from-[#0F2544] via-[#0A1B33] to-[#071426] p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#7DD3FC]">
                    <span>0{idx + 1}</span>
                    <span>{displayName.split(' ')[0]}</span>
                  </div>

                  {/* Clean Minimal Portrait Silhouette + Icon */}
                  <div className="my-auto flex flex-col items-center gap-3">
                    <div className="w-20 h-20 rounded-full bg-[#071426] border border-[#38BDF8]/35 flex items-center justify-center">
                      {Icon && <Icon className="w-8 h-8 text-[#38BDF8]" />}
                    </div>
                    <div className="w-28 h-24 rounded-t-[44px] bg-[#16345E]/65 border-t border-x border-[#38BDF8]/20" />
                  </div>

                  <div className="space-y-0.5 text-center">
                    <p className="font-display text-base font-bold text-[#F0F6FC]">{slide.title}</p>
                    <p className="text-[11px] font-mono-tabular text-[#94A3B8]">{slide.subtitle}</p>
                  </div>
                </div>
              )}
            </motion.button>
          );
        })}

        {/* Left / Right Controls */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous portrait"
              className="absolute left-1 sm:left-3 z-40 w-10 h-10 rounded-full bg-[#0A1B33]/90 border border-[#38BDF8]/30 text-[#F0F6FC] flex items-center justify-center hover:border-[#38BDF8] hover:bg-[#0F2544] transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next portrait"
              className="absolute right-1 sm:right-3 z-40 w-10 h-10 rounded-full bg-[#0A1B33]/90 border border-[#38BDF8]/30 text-[#F0F6FC] flex items-center justify-center hover:border-[#38BDF8] hover:bg-[#0F2544] transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Caption + Slim Progress Track (Inspired by Reference Screenshot) */}
      <div className="w-full max-w-[300px] space-y-2.5 text-center">
        <div>
          <p className="font-display text-sm font-bold text-[#F0F6FC]">{currentSlide.title}</p>
          <p className="text-[11px] font-mono-tabular text-[#7DD3FC]">
            {safeIndex + 1} / {slides.length} · {currentSlide.subtitle}
          </p>
        </div>
        <div className="flex items-center justify-center gap-1.5">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Select ${s.title}`}
              className={`h-1.5 rounded-full transition-all ${
                idx === safeIndex
                  ? 'w-10 bg-[#38BDF8]'
                  : 'w-4 bg-[#38BDF8]/25 hover:bg-[#38BDF8]/50'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
