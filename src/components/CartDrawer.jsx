import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";

const dpoMerchantId = import.meta.env.VITE_DPO_MERCHANT_ID || "";

export default function CartDrawer({ isOpen, onClose, cart, totalUnits, subtotal, onUpdateQty, onCheckout }) {
    const [viewMode, setViewMode] = useState("CART_INDEX");
    const [formData, setFormData] = useState({ name: "", email: "", address: "", city: "" });
    const [shipping, setShipping] = useState(0);
    const [tax, setTax] = useState(0);
    const [totalWithShipping, setTotalWithShipping] = useState(subtotal);
    const [creatingDpoPayment, setCreatingDpoPayment] = useState(false);
    const [paymentError, setPaymentError] = useState(null);

    // Reference hook to handle container axis alignment resets
    const formScrollContainerRef = useRef(null);

    // Trigger auto-scroll correction matrix on phase transitions
    useEffect(() => {
        if (formScrollContainerRef.current) {
            formScrollContainerRef.current.scrollTop = 0;
        }
    }, [viewMode]);

    // Reset state flags cleanly when drawer lifecycle toggles offline
    useEffect(() => {
        if (!isOpen) {
            setViewMode("CART_INDEX");
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch("/api/calculate-shipping-tax", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ subtotal, city: formData.city })
            });
            const data = await res.json();
            setShipping(data.shipping);
            setTax(data.tax);
            setTotalWithShipping(data.total);
            setViewMode("PAYMENT");
        } catch (err) {
            alert("Failed to calculate shipping/tax");
        }
    };

    const handleDpoPayment = async () => {
        setPaymentError(null);
        setCreatingDpoPayment(true);

        try {
            const response = await fetch("/api/create-dpo-transaction", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    cart,
                    shippingDetails: formData,
                    subtotal,
                    shipping,
                    tax,
                    total: totalWithShipping,
                }),
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || "Failed to create DPO transaction");
            }

            window.location.href = data.checkoutPath;
        } catch (err) {
            setPaymentError(err.message || "Unable to start DPO payment.");
        } finally {
            setCreatingDpoPayment(false);
        }
    };

    return (
        <>
            {/* Backdrop Shield */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.5 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="fixed inset-0 bg-black z-40 backdrop-blur-xs cursor-pointer"
            />

            {/* Panel Block Drawer */}
            <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "tween", ease: "easeInOut", duration: 0.2 }}
                className="fixed inset-y-0 right-0 w-full sm:w-[440px] bg-[#090909] border-l border-neutral-900 p-6 flex flex-col z-50 shadow-2xl font-mono text-white"
            >
                {/* Dynamic Header Node */}
                <div className="flex justify-between items-center border-b border-neutral-900 pb-5 mb-5">
                    <div>
                        <h2 className="text-xs font-bold tracking-[0.25em] text-neutral-200 uppercase">
                            {viewMode === "CART_INDEX" ? "ACTIVE REGISTRATION" : viewMode === "SHIPPING_FORM" ? "SHIPPING ROUTING METRIC" : "PAYMENT PROTOCOL"}
                        </h2>
                        <p className="text-[9px] text-neutral-600 tracking-wider mt-0.5 uppercase">
                            {viewMode === "CART_INDEX" ? "SECURE TRANSACTION BUFFER LAYER" : viewMode === "SHIPPING_FORM" ? "ENTER DESTINATION CREDENTIALS" : "ENTER PAYMENT CREDENTIALS"}
                        </p>
                    </div>
                    <button
                        onClick={() => {
                            if (viewMode === "PAYMENT") {
                                setViewMode("SHIPPING_FORM");
                            } else if (viewMode === "SHIPPING_FORM") {
                                setViewMode("CART_INDEX");
                            } else {
                                onClose();
                            }
                        }}
                        className="text-neutral-500 hover:text-white border border-neutral-800 px-3 py-1 text-[10px] tracking-widest bg-neutral-950 transition-all uppercase cursor-pointer"
                    >
                        {viewMode === "PAYMENT" ? "[ BACK ]" : viewMode === "SHIPPING_FORM" ? "[ BACK ]" : "[ ESC ]"}
                    </button>
                </div>

                {viewMode === "CART_INDEX" ? (
                    <>
                        {/* List Body Matrix */}
                        <div className="flex-1 overflow-y-auto space-y-4 pr-1 scrollbar-none">
                            {cart.length === 0 && (
                                <div className="h-full flex flex-col items-center justify-center text-neutral-700 text-[10px] tracking-[0.3em] space-y-2 py-32">
                                    <span>BUFFER REGISTER CLEAR</span>
                                    <span className="text-[8px] text-neutral-800">NO OBJECTS IN MEMORY MANIFESTED</span>
                                </div>
                            )}

                            {cart.map((item) => (
                                <div key={item.compositeKey} className="flex gap-4 border-b border-neutral-900/60 pb-4 items-center">
                                    <div className="w-12 h-12 bg-neutral-950 flex-shrink-0 border border-neutral-900 p-0.5 flex items-center justify-center overflow-hidden">
                                        <img
                                            src={item.image}
                                            alt={item.name}
                                            className="max-h-full max-w-full object-contain"
                                            onError={(e) => {
                                                if (!e.target.src.endsWith(".jpg")) {
                                                    e.target.src = item.image.replace(".png", ".jpg");
                                                } else {
                                                    e.target.style.display = "none";
                                                }
                                            }}
                                        />
                                    </div>

                                    <div className="flex-1 space-y-0.5">
                                        <h4 className="text-xs font-bold tracking-tight text-neutral-300 line-clamp-1 uppercase">{item.name}</h4>
                                        <p className="text-[9px] text-neutral-600 tracking-widest uppercase">
                                            SZ: {item.size} — ${item.price} PER UNIT
                                        </p>

                                        <div className="flex items-center gap-2 mt-2 border border-neutral-900 w-fit px-2 py-0.5 bg-black select-none">
                                            <button onClick={() => onUpdateQty(item.compositeKey, -1)} className="text-neutral-600 hover:text-white text-xs px-0.5 transition cursor-pointer">-</button>
                                            <span className="text-[10px] font-bold min-w-[14px] text-center text-neutral-400">{item.qty}</span>
                                            <button onClick={() => onUpdateQty(item.compositeKey, 1)} className="text-neutral-600 hover:text-white text-xs px-0.5 transition cursor-pointer">+</button>
                                        </div>
                                    </div>

                                    <div className="text-xs font-medium text-neutral-300">${item.price * item.qty}</div>
                                </div>
                            ))}
                        </div>

                        {/* Sticky Action Footer */}
                        <div className="border-t border-neutral-900 pt-5 mt-4">
                            <div className="flex justify-between items-baseline mb-5">
                                <span className="text-[10px] tracking-[0.25em] text-neutral-500 uppercase">AGGREGATE SUM</span>
                                <span className="text-base font-bold text-white">${subtotal}</span>
                            </div>

                            <button
                                onClick={() => setViewMode("SHIPPING_FORM")}
                                disabled={cart.length === 0}
                                className="w-full py-3.5 bg-white text-black font-bold text-[11px] tracking-[0.2em] hover:bg-neutral-200 transition-all disabled:bg-neutral-900 disabled:text-neutral-600 disabled:cursor-not-allowed uppercase cursor-pointer"
                            >
                                PROCEED TO SHIPPING PROTOCOL
                            </button>
                        </div>
                    </>
                ) : viewMode === "SHIPPING_FORM" ? (
                    /* SHIPPING FORM INTERACTION ROUTE */
                    <form onSubmit={handleFormSubmit} className="flex-1 flex flex-col justify-between">
                        <div
                            ref={formScrollContainerRef}
                            className="space-y-4 overflow-y-auto pr-1 scrollbar-none"
                        >
                            <div className="space-y-1.5">
                                <label className="text-[9px] tracking-widest text-neutral-500 uppercase block">RECIPIENT NAME</label>
                                <input
                                    required
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    className="w-full bg-black border border-neutral-900 focus:border-neutral-500 focus:outline-hidden text-xs px-3 py-2.5 text-neutral-200 tracking-wider font-mono uppercase"
                                    placeholder="e.g. LEANO"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[9px] tracking-widest text-neutral-500 uppercase block">COMMUNICATION NODE (EMAIL)</label>
                                <input
                                    required
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleInputChange}
                                    className="w-full bg-black border border-neutral-900 focus:border-neutral-500 focus:outline-hidden text-xs px-3 py-2.5 text-neutral-200 tracking-wider font-mono"
                                    placeholder="e.g. ARCHIVE@CEMENTED.COM"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[9px] tracking-widest text-neutral-500 uppercase block">STREET ROUTING COORDINATES</label>
                                <input
                                    required
                                    type="text"
                                    name="address"
                                    value={formData.address}
                                    onChange={handleInputChange}
                                    className="w-full bg-black border border-neutral-900 focus:border-neutral-500 focus:outline-hidden text-xs px-3 py-2.5 text-neutral-200 tracking-wider font-mono uppercase"
                                    placeholder="STREET NAME, PLOT NUMBER"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[9px] tracking-widest text-neutral-500 uppercase block">SECTOR HUB / CITY</label>
                                <input
                                    required
                                    type="text"
                                    name="city"
                                    value={formData.city}
                                    onChange={handleInputChange}
                                    className="w-full bg-black border border-neutral-900 focus:border-neutral-500 focus:outline-hidden text-xs px-3 py-2.5 text-neutral-200 tracking-wider font-mono uppercase"
                                    placeholder="GABORONE"
                                />
                            </div>
                        </div>

                        <div className="border-t border-neutral-900 pt-5 mt-4">
                            <div className="space-y-2 mb-4 text-[10px] tracking-wider text-neutral-500 uppercase">
                                <div className="flex justify-between"><span>SUBTOTAL</span><span className="text-white font-bold">${subtotal}</span></div>
                                <div className="flex justify-between"><span>ESTIMATED SHIPPING</span><span className="text-white font-bold">$10.00</span></div>
                                <div className="flex justify-between"><span>ESTIMATED TAX (10%)</span><span className="text-white font-bold">${(subtotal * 0.10).toFixed(2)}</span></div>
                                <div className="flex justify-between border-t border-neutral-800 pt-2"><span>ESTIMATED TOTAL</span><span className="text-white font-bold">${(subtotal + 10 + subtotal * 0.10).toFixed(2)}</span></div>
                            </div>
                            <button
                                type="submit"
                                className="w-full py-3.5 bg-white text-black font-bold text-[11px] tracking-[0.2em] hover:bg-neutral-200 transition-all uppercase cursor-pointer"
                            >
                                PROCEED TO PAYMENT
                            </button>
                        </div>
                    </form>
                ) : (
                    <div className="flex-1 flex flex-col justify-between">
                        <div ref={formScrollContainerRef} className="space-y-4 overflow-y-auto pr-1 scrollbar-none">
                            {paymentError && <div className="text-[10px] text-red-500 font-bold">{paymentError}</div>}

                            <div className="space-y-3">
                                <div className="space-y-1.5">
                                    <p className="text-[9px] tracking-widest text-neutral-500 uppercase">DESTINATION RECIPIENT</p>
                                    <p className="text-sm text-neutral-200">{formData.name || "--"}</p>
                                </div>

                                <div className="space-y-1.5">
                                    <p className="text-[9px] tracking-widest text-neutral-500 uppercase">COMMUNICATION NODE</p>
                                    <p className="text-sm text-neutral-200">{formData.email || "--"}</p>
                                </div>

                                <div className="space-y-1.5">
                                    <p className="text-[9px] tracking-widest text-neutral-500 uppercase">DESTINATION HUB</p>
                                    <p className="text-sm text-neutral-200">{formData.city || "--"}</p>
                                </div>

                                <div className="space-y-1.5">
                                    <p className="text-[9px] tracking-widest text-neutral-500 uppercase">DPO MERCHANT ID</p>
                                    <p className="text-sm text-neutral-200 break-all">{dpoMerchantId || "Not configured"}</p>
                                </div>

                                <div className="space-y-1.5">
                                    <p className="text-[9px] tracking-widest text-neutral-500 uppercase">PAYMENT INTEGRATION</p>
                                    <p className="text-sm text-neutral-200">DPO Pay redirect</p>
                                </div>

                                <div className="space-y-1.5">
                                    <p className="text-[9px] tracking-widest text-neutral-500 uppercase">TOTAL TO PROCESS</p>
                                    <p className="text-sm text-neutral-200">${totalWithShipping.toFixed(2)}</p>
                                </div>
                            </div>
                        </div>

                        <div className="border-t border-neutral-900 pt-5 mt-4">
                            <div className="space-y-2 mb-4 text-[10px] tracking-wider text-neutral-500 uppercase">
                                <div className="flex justify-between"><span>SUBTOTAL</span><span className="text-white font-bold">${subtotal}</span></div>
                                <div className="flex justify-between"><span>SHIPPING</span><span className="text-white font-bold">${shipping.toFixed(2)}</span></div>
                                <div className="flex justify-between"><span>TAX</span><span className="text-white font-bold">${tax.toFixed(2)}</span></div>
                                <div className="flex justify-between border-t border-neutral-800 pt-2"><span>TOTAL</span><span className="text-white font-bold">${totalWithShipping.toFixed(2)}</span></div>
                            </div>
                            <button
                                type="button"
                                onClick={handleDpoPayment}
                                disabled={creatingDpoPayment || !dpoMerchantId}
                                className="w-full py-3.5 bg-white text-black font-bold text-[11px] tracking-[0.2em] hover:bg-neutral-200 transition-all disabled:bg-neutral-800 disabled:text-neutral-600 uppercase cursor-pointer"
                            >
                                {creatingDpoPayment ? "REDIRECTING..." : "REDIRECT TO DPO PAY"}
                            </button>
                        </div>
                    </div>
                )}
            </motion.div>
        </>
    );
}