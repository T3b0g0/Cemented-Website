import { useState, useMemo } from "react";
import ProductCard from "./ProductCard";

export default function ProductGrid({ products = [], selectedSizes, onSizeSelect, onAdd, onViewDetails }) {
    const [activeFilter, setActiveFilter] = useState("ALL");

    // Filter Categories
    const categories = ["ALL", "HOODIE", "PANTS", "POLO"];

    // Filtered dataset selector matrix
    const filteredProducts = useMemo(() => {
        if (activeFilter === "ALL") return products;
        return products.filter((p) => p.type.toUpperCase() === activeFilter);
    }, [products, activeFilter]);

    return (
        <main className="max-w-7xl mx-auto px-4 py-12 font-mono text-white">
            {/* SYSTEM REGISTRATION FILTER CODES */}
            <div className="flex flex-wrap gap-2 mb-8 border-b border-neutral-900 pb-6">
                {categories.map((cat) => {
                    const isActive = activeFilter === cat;
                    return (
                        <button
                            key={cat}
                            onClick={() => setActiveFilter(cat)}
                            className={`text-[10px] tracking-[0.2em] px-4 py-2 border transition-all ${isActive
                                    ? "bg-white text-black border-white font-bold"
                                    : "border-neutral-900 text-neutral-500 hover:border-neutral-700 hover:text-neutral-300 bg-neutral-950/40"
                                }`}
                        >
              // CATEGORY.{cat}
                        </button>
                    );
                })}
            </div>

            {/* DIRECTORY HEADLINE INDEX */}
            <div className="text-[10px] text-neutral-600 tracking-widest uppercase border-b border-neutral-900 pb-3 mb-8 flex justify-between items-baseline">
                <span>ACTIVE TARGET DIRECTORY // PATH: ROOT.{activeFilter}</span>
                <span>REGISTERED COUNT: {filteredProducts.length}</span>
            </div>

            {/* CONDITIONAL SYSTEM DISPLAY */}
            {filteredProducts.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center border border-dashed border-neutral-900 text-neutral-700 text-[10px] tracking-widest">
                    <span>[ FILE POINTER VACANT ]</span>
                    <span className="text-[8px] text-neutral-800 mt-1">NO ITEMS PRESENT IN THIS CATEGORY ARCHIVE</span>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredProducts.map((prod) => (
                        <ProductCard
                            key={prod.id}
                            item={prod}
                            currentSize={selectedSizes[prod.id] || prod.sizes[0]}
                            onSizeSelect={onSizeSelect}
                            onAdd={onAdd}
                            onViewDetails={onViewDetails}
                        />
                    ))}
                </div>
            )}
        </main>
    );
}