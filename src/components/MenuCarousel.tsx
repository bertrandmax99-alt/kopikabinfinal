import React, { useRef, useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { KopiKabinLogo } from "./KopiKabinLogo";
import { useMenu } from "../context/MenuContext";

const CARD_COLORS = [
  { bg: 'bg-brand-red', logo: 'text-brand-red' },
  { bg: 'bg-brand-blue', logo: 'text-brand-blue' },
  { bg: 'bg-brand-navy', logo: 'text-brand-yellow' },
];

export const MenuCarousel = () => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const { menuItems, loading } = useMenu();

  // Scroll to a card by index
  const scrollToIndex = useCallback((index: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const card = el.children[index] as HTMLElement | undefined;
    if (!card) return;
    el.scrollTo({ left: card.offsetLeft, behavior: 'smooth' });
    setCurrentIndex(index);
  }, []);

  // Track current card on scroll
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || menuItems.length === 0) return;

    let raf: number;
    const handleScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const cards = Array.from(el.children) as HTMLElement[];
        const scrollLeft = el.scrollLeft;
        let minDist = Infinity;
        let closest = 0;
        cards.forEach((card, i) => {
          const dist = Math.abs(card.offsetLeft - scrollLeft);
          if (dist < minDist) { minDist = dist; closest = i; }
        });
        setCurrentIndex(closest);
      });
    };

    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', handleScroll);
      cancelAnimationFrame(raf);
    };
  }, [menuItems.length]);

  const prev = () => scrollToIndex(Math.max(0, currentIndex - 1));
  const next = () => scrollToIndex(Math.min(menuItems.length - 1, currentIndex + 1));
  const canPrev = currentIndex > 0;
  const canNext = currentIndex < menuItems.length - 1;

  const skeletonItems = loading && menuItems.length === 0;

  return (
    <section id="menu" className="py-16 md:py-24 bg-brand-yellow overflow-hidden relative border-b-[6px] border-brand-blue bg-tech-grid">
      {/* Background decor */}
      <div className="absolute top-10 right-10 flex gap-2 opacity-30 z-0 pointer-events-none">
        <div className="w-4 h-20 bg-brand-blue transform rotate-45" />
        <div className="w-4 h-20 bg-brand-red transform rotate-45" />
      </div>

      {/* Header */}
      <div className="max-w-7xl mx-auto px-4 md:px-12 relative z-10 mb-8 md:mb-12 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="font-mono text-brand-red text-sm font-bold tracking-widest border-[2px] border-brand-red inline-block px-3 py-1 mb-4 bg-white">
            SEC_01.5 // INVENTORY
          </div>
          <h2 className="text-5xl md:text-7xl font-black uppercase text-brand-navy leading-none">
            MENU <span className="text-brand-blue font-mono">{`[SYS]`}</span>
          </h2>
        </div>

        {/* Desktop prev/next */}
        <div className="hidden md:flex items-center gap-3">
          <button
            onClick={prev}
            disabled={!canPrev}
            aria-label="Previous item"
            className="w-12 h-12 border-[3px] border-brand-navy bg-white hover:bg-brand-navy hover:text-white flex items-center justify-center transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronLeft size={22} strokeWidth={3} />
          </button>
          <span className="font-mono text-sm font-bold text-brand-navy w-16 text-center">
            {skeletonItems ? '— / —' : `${currentIndex + 1} / ${menuItems.length}`}
          </span>
          <button
            onClick={next}
            disabled={!canNext}
            aria-label="Next item"
            className="w-12 h-12 border-[3px] border-brand-navy bg-white hover:bg-brand-navy hover:text-white flex items-center justify-center transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronRight size={22} strokeWidth={3} />
          </button>
        </div>
      </div>

      {/* Scroll container */}
      <div
        ref={scrollRef}
        className="flex gap-5 md:gap-8 overflow-x-auto pb-6 px-4 md:px-12"
        style={{
          scrollSnapType: 'x mandatory',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {skeletonItems
          ? [...Array(3)].map((_, i) => (
              <div
                key={i}
                style={{ scrollSnapAlign: 'start' }}
                className="w-[82vw] sm:w-[300px] md:w-[320px] shrink-0 bg-white/50 border-[4px] border-brand-blue h-[440px] animate-pulse"
              />
            ))
          : menuItems.map((item, i) => {
              const color = CARD_COLORS[i % CARD_COLORS.length];
              return (
                <div
                  key={item.id}
                  style={{ scrollSnapAlign: 'start' }}
                  className="w-[82vw] sm:w-[300px] md:w-[320px] shrink-0 bg-white border-[4px] border-brand-blue hover:border-brand-red brutal-shadow group relative flex flex-col transition-colors duration-300"
                >
                  {/* Image / color block */}
                  <div className={`h-44 md:h-60 relative overflow-hidden border-b-[4px] border-brand-blue group-hover:border-brand-red transition-colors duration-300 flex items-center justify-center ${color.bg}`}>
                    <div className="absolute inset-0 bg-tech-grid opacity-20" />
                    <div className="absolute top-3 left-3 font-mono text-[10px] font-bold tracking-widest px-2 py-1 bg-white text-brand-navy border-[2px] border-brand-navy z-10">
                      {item.cat}
                    </div>
                    <div className="absolute top-3 right-3 font-mono text-[10px] font-bold border-[2px] border-white text-white px-2 py-1 animate-pulse z-10">
                      LIVE
                    </div>

                    <div className="relative z-10 w-24 h-24 md:w-32 md:h-32 border-[4px] border-white/80 flex items-center justify-center bg-white overflow-hidden shadow-[4px_4px_0px_rgba(0,0,0,0.3)]">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <KopiKabinLogo className={`w-14 h-14 ${color.logo}`} />
                      )}
                    </div>

                    {/* Scan line on hover */}
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/20 to-transparent w-full h-[15%] opacity-0 group-hover:animate-scanline group-hover:opacity-100 transition-opacity mix-blend-soft-light" />
                  </div>

                  {/* Text content */}
                  <div className="p-5 flex-grow flex flex-col">
                    <div className="flex justify-between items-start mb-2 gap-2">
                      <h3 className="font-black text-lg md:text-xl uppercase leading-tight">{item.name}</h3>
                    </div>
                    <div className="font-mono text-lg font-black text-brand-red mb-3">
                      Rp {Number(item.price).toLocaleString('id-ID')}
                    </div>
                    <p className="text-sm border-b-[2px] border-dotted border-gray-300 pb-3 mb-3 font-medium opacity-70 flex-grow leading-relaxed">
                      {item.desc}
                    </p>
                    <div className="mt-auto">
                      <div className="flex justify-between text-[10px] font-mono font-bold text-gray-500 mb-1">
                        <span>CAFFEINE_LVL</span>
                        <span>{item.power}</span>
                      </div>
                      <div className="w-full h-2 bg-gray-200">
                        <div
                          className="h-full bg-brand-blue group-hover:bg-brand-red transition-colors duration-300"
                          style={{ width: item.power }}
                        />
                      </div>
                    </div>
                  </div>

                  <button className="w-full bg-brand-yellow text-brand-blue font-black uppercase tracking-widest py-3 border-t-[4px] border-brand-blue group-hover:border-brand-red flex items-center justify-center gap-2 hover:bg-brand-blue hover:text-brand-yellow transition-all duration-300 text-sm">
                    <Plus size={18} strokeWidth={3} />
                    ADD_PROTOCOL
                  </button>
                </div>
              );
            })}
      </div>

      {/* Dot + mobile arrow navigation */}
      {!skeletonItems && menuItems.length > 0 && (
        <div className="flex justify-center items-center gap-2 mt-6 px-4">
          <button
            onClick={prev}
            disabled={!canPrev}
            aria-label="Previous"
            className="md:hidden w-9 h-9 border-[3px] border-brand-navy bg-white flex items-center justify-center transition-all disabled:opacity-30 disabled:cursor-not-allowed mr-2 hover:bg-brand-navy hover:text-white"
          >
            <ChevronLeft size={18} strokeWidth={3} />
          </button>

          {menuItems.map((_, i) => (
            <button
              key={i}
              onClick={() => scrollToIndex(i)}
              aria-label={`Go to item ${i + 1}`}
              className={`h-3 border-[2px] border-brand-navy transition-all duration-300 ${
                i === currentIndex
                  ? 'w-8 bg-brand-blue'
                  : 'w-3 bg-white hover:bg-brand-blue/40'
              }`}
            />
          ))}

          <button
            onClick={next}
            disabled={!canNext}
            aria-label="Next"
            className="md:hidden w-9 h-9 border-[3px] border-brand-navy bg-white flex items-center justify-center transition-all disabled:opacity-30 disabled:cursor-not-allowed ml-2 hover:bg-brand-navy hover:text-white"
          >
            <ChevronRight size={18} strokeWidth={3} />
          </button>
        </div>
      )}
    </section>
  );
};
