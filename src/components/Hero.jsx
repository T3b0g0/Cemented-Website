export default function Hero() {
    return (
        <header className="h-[65vh] flex flex-col justify-center items-center relative px-4 text-center border-b border-neutral-900 overflow-hidden bg-black font-mono">
            <div className="absolute inset-0 opacity-25 pointer-events-none bg-[linear-gradient(to_right,#141414_1px,transparent_1px),linear-gradient(to_bottom,#141414_1px,transparent_1px)] bg-[size:24px_24px]" />

            <div className="relative z-10 max-w-lg mx-auto flex flex-col items-center">
                <img
                    src="/assets/brand/SCRIPT-LOGO.png"
                    alt="Cemented Script Typography"
                    className="w-72 max-w-full object-contain mb-2 brightness-125"
                    onError={(e) => { e.target.style.display = "none"; }}
                />
                <span className="text-[10px] text-neutral-500 tracking-[0.45em] uppercase block mt-4">
                    SYSTEM ARCHIVE // GLOBAL SERIES 2026
                </span>
            </div>
        </header>
    );
}