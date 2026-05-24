import { motion } from "framer-motion";

export default function ProductModal({ isOpen, onClose, item, currentSize, onSizeSelect, onAdd }) {
  if (!isOpen || !item) return null;

  const activeSizeSelection = currentSize || item.sizes[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 font-mono text-white">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.8 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/90 backdrop-blur-md cursor-pointer"
      />

      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="bg-[#0D0D0D] border border-neutral-800 w-full max-w-3xl max-h-[90vh] overflow-y-auto relative grid grid-cols-1 md:grid-cols-2 p-6 gap-6 shadow-2xl z-10"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-neutral-500 hover:text-white text-xs border border-neutral-900 hover:border-neutral-700 bg-black px-2.5 py-1 transition-all"
        >
          [ CLOSE ]
        </button>

        <div className="bg-neutral-950 border border-neutral-900 h-80 md:h-auto flex items-center justify-center p-4 relative overflow-hidden">
          <img 
            src={item.image} 
            alt={item.name} 
            className="max-h-full max-w-full object-contain select-none" 
          />
        </div>

        <div className="flex flex-col justify-between space-y-6">
          <div>
            <span className="text-[10px] text-neutral-600 tracking-[0.3em] uppercase block">
              {item.ref} // SYSTEM MANIFEST RECORD
            </span>
            <h2 className="text-lg font-bold tracking-tight text-neutral-100 uppercase mt-1">
              {item.name}
            </h2>
            <p className="text-sm font-semibold text-neutral-400 mt-2">
              ${item.price}.00 USD
            </p>
            
            <div className="mt-4 border-t border-neutral-900 pt-4">
              <p className="text-[10px] text-neutral-500 leading-relaxed tracking-wide uppercase">
                SYSTEM IDENTIFIER CODE SPECIFICATION RECORDED FOR HIGH DENSITY MANUFACTURING PROCESS. 
                ANTI-GRAVITY ARCHIVE ARRAY REPLICATION RE-COMPILATION COMPLETE.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col gap-2">
              <span className="text-[10px] text-neutral-500 tracking-widest uppercase">
                AVAILABLE ALIGNMENTS (SIZE)
              </span>
              <div className="flex gap-1.5">
                {item.sizes.map((sz) => {
                  const isMatch = activeSizeSelection === sz;
                  return (
                    <button
                      key={sz}
                      onClick={() => onSizeSelect(item.id, sz)}
                      className={`w-9 h-8 text-xs font-bold border transition-all ${
                        isMatch
                          ? "bg-white text-black border-white"
                          : "border-neutral-900 text-neutral-500 hover:border-neutral-700 hover:text-neutral-300 bg-neutral-950"
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={() => {
                onAdd(item, activeSizeSelection);
                onClose();
              }}
              className="w-full py-3.5 bg-neutral-100 text-black text-xs font-bold tracking-[0.25em] hover:bg-white transition-all uppercase"
            >
              INITIALIZE SYSTEM INGESTION
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}