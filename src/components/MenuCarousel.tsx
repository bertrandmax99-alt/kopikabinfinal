import React, { useRef, useState, useEffect } from "react";
import { motion } from "motion/react";
import { Coffee, Plus, Terminal } from "lucide-react";
import { KopiKabinLogo } from "./KopiKabinLogo";
import { useMenu } from "../context/MenuContext";

export const MenuCarousel = () => {
  const carouselRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const { menuItems } = useMenu();

  useEffect(() => {
    if (carouselRef.current) {
      setWidth(carouselRef.current.scrollWidth - carouselRef.current.offsetWidth);
    }
    
    const handleResize = () => {
      if (carouselRef.current) {
        setWidth(carouselRef.current.scrollWidth - carouselRef.current.offsetWidth);
      }
    };
    
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <section id="menu" className="py-24 bg-brand-yellow overflow-hidden relative border-b-[6px] border-brand-blue bg-tech-grid">
      {/* Background Decor */}
      <div className="absolute top-10 right-10 flex gap-2 opacity-50 z-0">
         <div className="w-4 h-24 bg-brand-blue transform rotate-45"></div>
         <div className="w-4 h-24 bg-brand-red transform rotate-45"></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-12 relative z-10 mb-12 flex flex-col md:flex-row md:items-end justify-between">
        <div>
          <div className="font-mono text-brand-red text-sm font-bold tracking-widest border-[2px] border-brand-red inline-block px-3 py-1 mb-4 bg-white">
            SEC_01.5 // INVENTORY
          </div>
          <h2 className="text-5xl md:text-7xl font-black uppercase text-brand-navy leading-none">
            MENU <span className="text-brand-blue font-mono">{`[SYS]`}</span>
          </h2>
        </div>
        
        <div className="mt-6 md:mt-0 flex items-center gap-4 hidden md:flex font-mono text-sm font-bold text-brand-navy">
           <span className="w-8 h-[2px] bg-brand-navy"></span>
           DRAG TO BROWSE
           <Terminal size={18} />
        </div>
      </div>

      <motion.div ref={carouselRef} className="cursor-grab active:cursor-grabbing pl-4 md:pl-12 lg:pl-[calc((100vw-80rem)/2+3rem)]">
        <motion.div 
          drag="x" 
          dragConstraints={{ right: 0, left: -width }} 
          className="flex gap-8 pb-12 pr-12 w-max"
        >
          {menuItems.map((item, i) => (
            <motion.div 
              key={item.id}
              whileHover={{ y: -10, scale: 1.03 }}
              className="w-[280px] md:w-[320px] bg-white border-[4px] border-brand-blue hover:border-brand-red brutal-shadow group relative shrink-0 flex flex-col transition-colors duration-300"
            >
              {/* Image Placeholder / Visualizer */}
              <div className={`h-48 md:h-64 relative overflow-hidden border-b-[4px] border-brand-blue group-hover:border-brand-red transition-colors duration-300 p-6 flex flex-col items-center justify-center ${i % 3 === 0 ? 'bg-brand-red text-white' : i % 3 === 1 ? 'bg-brand-blue text-white' : 'bg-brand-yellow text-brand-navy'}`}>
                <div className="absolute inset-0 bg-tech-grid opacity-20 mix-blend-multiply"></div>
                <div className="absolute top-3 left-3 font-mono text-[10px] font-bold tracking-widest px-2 py-1 bg-white text-brand-navy border-[2px] border-brand-navy">TYPE: {item.cat}</div>
                <div className="absolute top-3 right-3 text-white font-mono text-[10px] font-bold border-[2px] border-white px-2 py-1 animate-pulse mix-blend-difference">LIVE</div>
                
                <motion.div 
                   whileHover={{ scale: 1.1, rotate: [0, -5, 5, 0] }}
                   transition={{ duration: 0.5 }}
                   className="relative z-10 w-28 h-28 md:w-36 md:h-36 rounded-none border-[4px] border-brand-navy flex items-center justify-center bg-white brutal-shadow cursor-default overflow-hidden"
                >
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <KopiKabinLogo className={`w-16 h-16 ${i % 3 === 0 ? 'text-brand-red' : i % 3 === 1 ? 'text-brand-blue' : 'text-brand-yellow stroke-black stroke-[4px]'}`} />
                  )}
                </motion.div>
                
                {/* Cyber Scanner */}
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/30 to-transparent w-full h-[15%] group-hover:animate-scanline opacity-0 group-hover:opacity-100 mix-blend-soft-light transition-opacity"></div>
              </div>

              {/* Content */}
              <div className="p-6 flex-grow flex flex-col">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="font-black text-2xl uppercase leading-tight">{item.name}</h3>
                  <div className="font-mono font-bold text-brand-blue bg-brand-yellow px-2 py-1 text-sm border-[2px] border-brand-blue whitespace-nowrap">
                    ID_#{item.id}
                  </div>
                </div>
                
                <div className="font-mono text-xl font-black text-brand-red mb-4">
                  Rp {Number(item.price).toLocaleString('id-ID')}
                </div>
                
                <p className="text-sm border-b-[2px] border-dotted border-gray-300 pb-4 mb-4 font-medium opacity-80 flex-grow font-sans">
                  {item.desc}
                </p>

                {/* Power Level Bar */}
                <div className="mt-auto">
                   <div className="flex justify-between text-[10px] font-mono font-bold text-gray-500 mb-1">
                     <span>CAFFEINE_LVL</span>
                     <span>{item.power}</span>
                   </div>
                   <div className="w-full h-2 bg-gray-200">
                     <div 
                       className="h-full bg-brand-blue group-hover:bg-brand-red transition-colors duration-300"
                       style={{ width: item.power }}
                     ></div>
                   </div>
                </div>
              </div>

              {/* Action Button */}
              <button className="w-full bg-brand-yellow text-brand-blue font-black uppercase tracking-widest py-4 border-t-[4px] border-brand-blue group-hover:border-brand-red flex items-center justify-center gap-2 hover:bg-brand-blue hover:text-brand-yellow transition-all duration-300 relative overflow-hidden group/btn">
                <span className="relative z-10 flex items-center gap-2 transition-transform duration-300 group-hover/btn:scale-110">
                  <Plus size={20} strokeWidth={3} className="transition-transform duration-300 group-hover/btn:rotate-90" /> ADD_PROTOCOL
                </span>
              </button>
            </motion.div>
          ))}
        </motion.div>
      </motion.div>
    </section>
  );
};
