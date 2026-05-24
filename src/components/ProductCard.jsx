import { motion } from "framer-motion";

export default function ProductCard({ item, currentSize, onSizeSelect, onAdd, onViewDetails }) {
  const activeSize = currentSize || item.sizes[0];

  return (
    <div className="bg-[#0C0C0C] border border-neutral-900 hover:border-neutral-800 transition-all duration-300 p-4 font-mono flex flex-col justify-between group h-full">
      {/* Product Image Wrapper */}
      <div 
        onClick={() => onViewDetails(item)}
        className="aspect-square bg-neutral-950/40 border border-neutral-900/60 p-4 flex items-center justify-center relative overflow-hidden cursor-pointer"
      >
        {/* Subtle grid lines background overlay in image container */}
        <div className="absolute inset-0 opacity-5 pointer-events-none bg-[linear-gradient(to_right,#555_1px,transparent_1px),linear-gradient(to_bottom,#555_1px,transparent_1px)] bg-[size:10px_10px]" />
        
        {/* Tech Corner Accents */}
        <div className="absolute top-1 left-1 w-1.5 h-1.5 border-t border-l border-neutral-800" />
        <div className="absolute top-1 right-1 w-1.5 h-1.5 border-t border-r border-neutral-800" />
        <div className="absolute bottom-1 left-1 w-1.5 h-1.5 border-b border-l border-neutral-800" />
        <div className="absolute bottom-1 right-1 w-1.5 h-1.5 border-b border-r border-neutral-800" />

        <motion.img
          whileHover={{ scale: 1.05 }}
          transition={{ duration: 0.3 }}
          src={item.image}
          alt={item.name}
          className="max-h-full max-w-full object-contain select-none filter brightness-95 group-hover:brightness-105"
          onError={(e) => {
            if (!e.target.src.endsWith(".jpg")) {
              e.target.src = item.image.replace(".png", ".jpg");
            } else {
              e.target.style.display = "none";
            }
          }}
        />
      </div>

      {/* Info Block */}
      <div className="mt-4 space-y-3 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex justify-between items-baseline text-[9px] text-neutral-600 tracking-wider">
            <span>{item.ref}</span>
            <span>TYPE // {item.type.toUpperCase()}</span>
          </div>
          <h3 
            onClick={() => onViewDetails(item)}
            className="text-xs font-bold text-neutral-200 mt-1 hover:text-white transition-colors cursor-pointer tracking-wide uppercase line-clamp-2 h-8"
          >
            {item.name}
          </h3>
          <div className="text-xs font-bold text-neutral-400 mt-1">
            ${item.price}.00 USD
          </div>
        </div>

        {/* Sizes & Add Section */}
        <div className="space-y-3 pt-3 border-t border-neutral-900">
          {/* Size Selector */}
          <div className="flex items-center justify-between">
            <span className="text-[8px] text-neutral-500 tracking-widest">SIZE_ALIGN:</span>
            <div className="flex gap-1">
              {item.sizes.map((sz) => {
                const isSelected = activeSize === sz;
                return (
                  <button
                    key={sz}
                    onClick={() => onSizeSelect(item.id, sz)}
                    className={`w-6 h-6 text-[9px] font-bold border transition-all ${
                      isSelected
                        ? "bg-white text-black border-white"
                        : "border-neutral-900 text-neutral-600 hover:border-neutral-700 hover:text-neutral-400 bg-neutral-950/20"
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Row */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => onAdd(item, activeSize)}
              className="py-2 bg-neutral-100 hover:bg-white text-black text-[9px] font-bold tracking-widest transition-all uppercase cursor-pointer"
            >
              [ INGEST ]
            </button>
            <button
              onClick={() => onViewDetails(item)}
              className="py-2 bg-neutral-950 border border-neutral-900 hover:border-neutral-700 text-neutral-400 hover:text-white text-[9px] font-bold tracking-widest transition-all uppercase cursor-pointer"
            >
              [ SPECS ]
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}