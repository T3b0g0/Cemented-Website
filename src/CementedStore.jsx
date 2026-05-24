import { useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";

// Import Custom Modular Fragments
import Navigation from "./components/Navigation";
import Hero from "./components/Hero";
import ProductGrid from "./components/ProductGrid";
import CartDrawer from "./components/CartDrawer";
import ProductModal from "./components/ProductModal";
import AdminPortal from "./components/AdminPortal";

export default function CementedStore() {
    const [products, setProducts] = useState([]);
    const [currentView, setCurrentView] = useState("STORE"); // STORE || ADMIN
    const [cart, setCart] = useState([]);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [selectedSizes, setSelectedSizes] = useState({});

    // Dedicated modal tracking register
    const [activeModalItem, setActiveModalItem] = useState(null);

    // Sync System Session Cache
    useEffect(() => {
        const backup = localStorage.getItem("CMNT_ACTIVE_SESSION");
        if (backup) {
            try { setCart(JSON.parse(backup)); } catch (e) { }
        }
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        try {
            const res = await fetch("/api/products");
            const data = await res.json();
            setProducts(data);
        } catch (e) {
            console.error("Error fetching products:", e);
        }
    };

    useEffect(() => {
        localStorage.setItem("CMNT_ACTIVE_SESSION", JSON.stringify(cart));
    }, [cart]);

    // Actions
    const handleSizeSelect = (productId, size) => {
        setSelectedSizes((prev) => ({ ...prev, [productId]: size }));
    };

    const handleAddToCart = (product, size) => {
        const compositeKey = `${product.id}-${size}`;
        setCart((prev) => {
            const exists = prev.find((i) => i.compositeKey === compositeKey);
            if (exists) {
                return prev.map((i) => i.compositeKey === compositeKey ? { ...i, qty: i.qty + 1 } : i);
            }
            return [...prev, { ...product, size, qty: 1, compositeKey }];
        });
    };

    const handleUpdateQty = (compositeKey, scale) => {
        setCart((prev) =>
            prev
                .map((i) => (i.compositeKey === compositeKey ? { ...i, qty: i.qty + scale } : i))
                .filter((i) => i.qty > 0)
        );
    };

    const totalItemsCount = useMemo(() => cart.reduce((total, i) => total + i.qty, 0), [cart]);
    const grossValuation = useMemo(() => cart.reduce((total, i) => total + i.price * i.qty, 0), [cart]);

    // Upgraded transaction router to digest form submission vectors
    const executeCheckout = (shippingDetails) => {
        setCart([]);
        setIsDrawerOpen(false);
    };

    return (
        <div className="bg-[#0A0A0A] text-white min-h-screen antialiased">
            <Navigation 
                totalItemsCount={totalItemsCount} 
                onOpenCart={() => setIsDrawerOpen(true)} 
                currentView={currentView}
                onViewChange={setCurrentView}
            />

            {currentView === "STORE" ? (
                <>
                    <Hero />

                    {/* Grid wrapper initialized with detail viewport routing parameters */}
                    <ProductGrid
                        products={products}
                        selectedSizes={selectedSizes}
                        onSizeSelect={handleSizeSelect}
                        onAdd={handleAddToCart}
                        onViewDetails={(item) => setActiveModalItem(item)}
                    />
                </>
            ) : (
                <AdminPortal 
                    products={products}
                    onRefresh={fetchProducts}
                />
            )}

            {/* Side Drawer Transaction Panel Layer */}
            <AnimatePresence>
                <CartDrawer
                    isOpen={isDrawerOpen}
                    onClose={() => setIsDrawerOpen(false)}
                    cart={cart}
                    totalUnits={totalItemsCount}
                    subtotal={grossValuation}
                    onUpdateQty={handleUpdateQty}
                    onCheckout={executeCheckout}
                />
            </AnimatePresence>

            {/* Central Detail Display Pop-up Array Layer */}
            <AnimatePresence>
                <ProductModal
                    isOpen={activeModalItem !== null}
                    onClose={() => setActiveModalItem(null)}
                    item={activeModalItem}
                    currentSize={activeModalItem ? (selectedSizes[activeModalItem.id] || activeModalItem.sizes[0]) : null}
                    onSizeSelect={handleSizeSelect}
                    onAdd={handleAddToCart}
                />
            </AnimatePresence>
        </div>
    );
}