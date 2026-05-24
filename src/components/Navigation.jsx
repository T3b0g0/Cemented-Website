export default function Navigation({ totalItemsCount, onOpenCart, currentView, onViewChange }) {
    return (
        <nav className="fixed top-0 inset-x-0 h-16 bg-black/70 backdrop-blur-md border-b border-neutral-900 flex justify-between items-center px-6 z-40 font-mono text-white">
            <div className="flex items-center gap-3">
                <img
                    src="/assets/brand/C-LOGO.png"
                    alt="C"
                    className="h-5 w-auto object-contain brightness-110"
                    onError={(e) => { e.target.style.display = "none"; }}
                />
                <span className="font-bold tracking-[0.4em] text-xs sm:text-sm">CEMENTED</span>
            </div>

            <div className="flex items-center gap-3">
                <button
                    onClick={() => onViewChange(currentView === "STORE" ? "ADMIN" : "STORE")}
                    className="text-[10px] tracking-widest text-red-500 hover:text-red-400 border border-neutral-900 hover:border-neutral-700 px-4 py-1.5 bg-neutral-950/80 transition-all font-bold"
                >
                    {currentView === "STORE" ? "// PORTAL.SYS" : "// STORE.SYS"}
                </button>

                <button
                    onClick={onOpenCart}
                    className="text-[10px] tracking-widest text-neutral-400 hover:text-white transition-colors border border-neutral-900 hover:border-neutral-700 px-4 py-1.5 bg-neutral-950"
                >
                    MANIFEST INDEX [{totalItemsCount}]
                </button>
            </div>
        </nav>
    );
}