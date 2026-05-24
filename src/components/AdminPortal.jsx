import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

const STORAGE_KEY = "CMNT_ADMIN_TOKEN";

export default function AdminPortal({ products = [], onRefresh }) {
    const [token, setToken] = useState(null);
    const [loginLoading, setLoginLoading] = useState(false);
    const [loginError, setLoginError] = useState("");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");

    const [name, setName] = useState("");
    const [ref, setRef] = useState("");
    const [price, setPrice] = useState("");
    const [type, setType] = useState("hoodie");
    const [sizes, setSizes] = useState({ S: true, M: true, L: true, XL: true, XXL: false });
    const [imagePath, setImagePath] = useState("");

    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState("");
    const [isDragOver, setIsDragOver] = useState(false);

    const [adminTab, setAdminTab] = useState("PRODUCTS");
    const [adminUsers, setAdminUsers] = useState([]);
    const [adminOrders, setAdminOrders] = useState([]);
    const [newUserEmail, setNewUserEmail] = useState("");
    const [newUserUsername, setNewUserUsername] = useState("");
    const [newUserPassword, setNewUserPassword] = useState("");
    const [userCreateError, setUserCreateError] = useState("");
    const [userCreateLoading, setUserCreateLoading] = useState(false);

    const fileInputRef = useRef(null);

    useEffect(() => {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) setToken(saved);
    }, []);

    useEffect(() => {
        if (token) fetchAdminUsers();
    }, [token]);

    useEffect(() => {
        if (token) fetchOrders();
    }, [token]);

    const fetchOrders = async () => {
        try {
            const res = await fetch("/api/admin/orders", { headers: authHeaders() });
            if (res.ok) setAdminOrders(await res.json());
        } catch (e) {}
    };

    const handleUpdateOrderStatus = async (id, newStatus) => {
        try {
            const res = await fetch(`/api/admin/orders/${id}/status`, {
                method: "PATCH",
                headers: authHeaders({ "Content-Type": "application/json" }),
                body: JSON.stringify({ status: newStatus })
            });
            if (res.ok) fetchOrders();
        } catch (e) { alert("Failed to update status"); }
    };

    const handleDeleteOrder = async (id) => {
        if (!confirm("Delete this order?")) return;
        try {
            const res = await fetch(`/api/admin/orders/${id}`, { method: "DELETE", headers: authHeaders() });
            if (res.ok) fetchOrders();
        } catch (e) { alert("Failed to delete order"); }
    };

    const fetchAdminUsers = async () => {
        try {
            const res = await fetch("/api/admin/users", { headers: authHeaders() });
            if (res.ok) setAdminUsers(await res.json());
        } catch (e) {}
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        setUserCreateLoading(true);
        setUserCreateError("");
        try {
            const res = await fetch("/api/admin/users", {
                method: "POST",
                headers: authHeaders({ "Content-Type": "application/json" }),
                body: JSON.stringify({ username: newUserUsername, email: newUserEmail, password: newUserPassword })
            });
            const data = await res.json();
            if (res.ok) {
                setNewUserEmail(""); setNewUserUsername(""); setNewUserPassword("");
                fetchAdminUsers();
            } else {
                setUserCreateError(data.error || "Failed to create user");
            }
        } catch (err) {
            setUserCreateError("Network error");
        } finally {
            setUserCreateLoading(false);
        }
    };

    const handleDeleteUser = async (id, username) => {
        if (!confirm(`Delete admin user [${username}]?`)) return;
        try {
            const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE", headers: authHeaders() });
            if (res.ok) fetchAdminUsers();
            else alert("Failed to delete user");
        } catch (e) { alert("Network error"); }
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoginLoading(true);
        setLoginError("");
        try {
            const res = await fetch("/api/admin/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password }),
            });
            const data = await res.json();
            if (res.ok && data.token) {
                localStorage.setItem(STORAGE_KEY, data.token);
                setToken(data.token);
            } else {
                setLoginError(data.error || "Login failed");
            }
        } catch (err) {
            setLoginError("Network error. Is server running?");
        } finally {
            setLoginLoading(false);
        }
    };

    const handleLogout = async () => {
        if (!token) return;
        try {
            await fetch("/api/admin/logout", {
                method: "POST",
                headers: { Authorization: `Bearer ${token}` },
            });
        } catch (e) {}
        localStorage.removeItem(STORAGE_KEY);
        setToken(null);
    };

    const authHeaders = (extra = {}) => ({
        ...extra,
        Authorization: `Bearer ${token}`,
    });

    const handleSizeToggle = (size) => {
        setSizes(prev => ({ ...prev, [size]: !prev[size] }));
    };

    const processUpload = async (file) => {
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            setUploadError("Error: File must be an image type (.png, .jpg, .webp)");
            return;
        }
        setUploading(true);
        setUploadError("");
        const formData = new FormData();
        formData.append("image", file);
        try {
            const res = await fetch("/api/upload", {
                method: "POST",
                headers: authHeaders(),
                body: formData
            });
            const data = await res.json();
            if (res.ok && data.imagePath) {
                setImagePath(data.imagePath);
            } else {
                setUploadError(data.error || "File upload failed");
            }
        } catch (err) {
            console.error("Upload error:", err);
            setUploadError("API request error. Is backend server online?");
        } finally {
            setUploading(false);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        processUpload(file);
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragOver(true);
    };

    const handleDragLeave = () => {
        setIsDragOver(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragOver(false);
        const file = e.dataTransfer.files[0];
        processUpload(file);
    };

    const triggerFileSelect = () => {
        fileInputRef.current.click();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const activeSizes = Object.keys(sizes).filter(size => sizes[size]);
        if (!name || !ref || !price) {
            alert("CRITICAL: Input fields cannot be vacant.");
            return;
        }
        if (!imagePath) {
            alert("CRITICAL: Specimen image upload required.");
            return;
        }
        if (activeSizes.length === 0) {
            alert("CRITICAL: At least one size register must be selected.");
            return;
        }
        const newProduct = {
            name: name.toUpperCase(),
            ref: ref.toUpperCase(),
            price: parseFloat(price),
            type,
            sizes: activeSizes,
            image: imagePath
        };
        try {
            const res = await fetch("/api/products", {
                method: "POST",
                headers: authHeaders({ "Content-Type": "application/json" }),
                body: JSON.stringify(newProduct)
            });
            if (res.ok) {
                setName(""); setRef(""); setPrice(""); setImagePath("");
                setSizes({ S: true, M: true, L: true, XL: true, XXL: false });
                onRefresh();
            } else {
                alert("ERROR: System failed to register specimen.");
            }
        } catch (err) {
            console.error("Save error:", err);
            alert("ERROR: Server transaction error.");
        }
    };

    const handleDelete = async (id, prodName) => {
        if (!confirm(`WARNING: Are you sure you want to delete specimen [${prodName}] from system logs?`)) {
            return;
        }
        try {
            const res = await fetch(`/api/products/${id}`, {
                method: "DELETE",
                headers: authHeaders()
            });
            if (res.ok) {
                onRefresh();
            } else {
                alert("ERROR: Specimen purge aborted by system.");
            }
        } catch (err) {
            console.error("Delete error:", err);
            alert("ERROR: Purge network error.");
        }
    };

    if (!token) {
        return (
            <div className="max-w-7xl mx-auto px-4 py-24 font-mono text-white">
                <div className="max-w-md mx-auto bg-neutral-950 border border-neutral-900 p-8 relative">
                    <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-red-500"></div>
                    <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-red-500"></div>
                    <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-red-500"></div>
                    <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-red-500"></div>
                    <div className="mb-6">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse"></span>
                            <span className="text-[10px] tracking-widest text-red-500 uppercase font-bold">RESTRICTED ACCESS</span>
                        </div>
                        <h1 className="text-xl font-bold tracking-tight text-white">ADMIN AUTHENTICATION REQUIRED</h1>
                        <p className="text-neutral-500 text-xs mt-1">Enter valid portal credentials to proceed.</p>
                    </div>
                    <form onSubmit={handleLogin} className="space-y-4">
                        <div>
                            <label className="block text-[10px] text-neutral-500 tracking-widest mb-1.5 uppercase">USERNAME / EMAIL</label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="admin or admin@cemented.com"
                                className="w-full bg-black border border-neutral-900 focus:border-red-900 focus:outline-none p-3 text-xs tracking-wider placeholder:text-neutral-700"
                                required
                                autoComplete="username"
                            />
                        </div>
                        <div>
                            <label className="block text-[10px] text-neutral-500 tracking-widest mb-1.5 uppercase">PASSWORD</label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full bg-black border border-neutral-900 focus:border-red-900 focus:outline-none p-3 text-xs tracking-wider placeholder:text-neutral-700"
                                required
                                autoComplete="current-password"
                            />
                        </div>
                        {loginError && (
                            <div className="text-[10px] text-red-500 font-bold">{loginError}</div>
                        )}
                        <button
                            type="submit"
                            disabled={loginLoading}
                            className="w-full bg-red-600 hover:bg-red-700 disabled:bg-neutral-800 text-white font-bold text-[10px] tracking-[0.2em] py-3.5 border border-red-500 transition-all uppercase flex items-center justify-center gap-2"
                        >
                            {loginLoading ? (
                                <span className="flex items-center gap-2">
                                    <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                                    AUTHENTICATING...
                                </span>
                            ) : (
                                "// INITIATE LOGIN"
                            )}
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto px-4 py-24 font-mono text-white">
            <div className="flex flex-col border-b border-red-900 pb-6 mb-12 relative overflow-hidden">
                <div className="absolute right-0 top-0 h-full flex items-center pr-4 opacity-10 select-none">
                    <span className="text-8xl font-black font-sans text-red-500">PORTAL</span>
                </div>
                <div className="flex items-center gap-2 mb-2">
                    <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse"></span>
                    <span className="text-[10px] tracking-widest text-red-500 uppercase font-bold">CORE PORTAL SYSTEM ONLINE // UPLOADER RUNNING</span>
                </div>
                <h1 className="text-3xl font-bold tracking-tight text-white">SYSTEM FILE ARCHIVE & DROPS</h1>
                <p className="text-neutral-500 text-xs mt-1">Upload files, deploy drops, and maintain catalog inventory manifest.</p>
            </div>

            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                    <button onClick={() => setAdminTab("PRODUCTS")}
                        className={`text-[10px] tracking-widest font-bold px-4 py-1.5 border transition-all ${adminTab === "PRODUCTS" ? "text-red-500 border-red-900 bg-red-950/20" : "text-neutral-400 border-neutral-900 hover:border-neutral-700 bg-neutral-950/80"}`}>
                        [ PRODUCTS ]
                    </button>
                    <button onClick={() => setAdminTab("USERS")}
                        className={`text-[10px] tracking-widest font-bold px-4 py-1.5 border transition-all ${adminTab === "USERS" ? "text-red-500 border-red-900 bg-red-950/20" : "text-neutral-400 border-neutral-900 hover:border-neutral-700 bg-neutral-950/80"}`}>
                        [ USERS ]
                    </button>
                    <button onClick={() => setAdminTab("ORDERS")}
                        className={`text-[10px] tracking-widest font-bold px-4 py-1.5 border transition-all ${adminTab === "ORDERS" ? "text-red-500 border-red-900 bg-red-950/20" : "text-neutral-400 border-neutral-900 hover:border-neutral-700 bg-neutral-950/80"}`}>
                        [ ORDERS ]
                    </button>
                </div>
                <button onClick={handleLogout}
                    className="text-[10px] tracking-widest text-neutral-400 hover:text-red-500 border border-neutral-900 hover:border-red-900 px-4 py-1.5 bg-neutral-950/80 transition-all font-bold">
                    // TERMINATE SESSION
                </button>
            </div>

            {adminTab === "USERS" ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-5 bg-neutral-950 border border-neutral-900 p-6 relative">
                        <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-red-500"></div>
                        <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-red-500"></div>
                        <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-red-500"></div>
                        <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-red-500"></div>
                        <h2 className="text-xs tracking-[0.2em] font-bold text-red-500 mb-6 uppercase border-b border-neutral-900 pb-3">
                            [ CREATE ADMIN USER ]
                        </h2>
                        <form onSubmit={handleCreateUser} className="space-y-4">
                            <div>
                                <label className="block text-[10px] text-neutral-500 tracking-widest mb-1.5 uppercase">EMAIL</label>
                                <input type="email" value={newUserEmail} onChange={(e) => setNewUserEmail(e.target.value)}
                                    placeholder="user@cemented.com"
                                    className="w-full bg-black border border-neutral-900 focus:border-red-900 focus:outline-none p-3 text-xs tracking-wider placeholder:text-neutral-700" required />
                            </div>
                            <div>
                                <label className="block text-[10px] text-neutral-500 tracking-widest mb-1.5 uppercase">USERNAME</label>
                                <input type="text" value={newUserUsername} onChange={(e) => setNewUserUsername(e.target.value)}
                                    placeholder="newadmin"
                                    className="w-full bg-black border border-neutral-900 focus:border-red-900 focus:outline-none p-3 text-xs tracking-wider placeholder:text-neutral-700" required />
                            </div>
                            <div>
                                <label className="block text-[10px] text-neutral-500 tracking-widest mb-1.5 uppercase">PASSWORD</label>
                                <input type="password" value={newUserPassword} onChange={(e) => setNewUserPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="w-full bg-black border border-neutral-900 focus:border-red-900 focus:outline-none p-3 text-xs tracking-wider placeholder:text-neutral-700" required />
                            </div>
                            {userCreateError && <div className="text-[10px] text-red-500 font-bold">{userCreateError}</div>}
                            <button type="submit" disabled={userCreateLoading}
                                className="w-full bg-red-600 hover:bg-red-700 disabled:bg-neutral-800 text-white font-bold text-[10px] tracking-[0.2em] py-3.5 border border-red-500 transition-all uppercase">
                                {userCreateLoading ? "CREATING..." : "// CREATE USER"}
                            </button>
                        </form>
                    </div>
                    <div className="lg:col-span-7 flex flex-col bg-neutral-950 border border-neutral-900 p-6 relative">
                        <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-neutral-800"></div>
                        <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-neutral-800"></div>
                        <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-neutral-800"></div>
                        <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-neutral-800"></div>
                        <h2 className="text-xs tracking-[0.2em] font-bold text-neutral-400 mb-6 uppercase border-b border-neutral-900 pb-3">
                            [ ADMIN USER INDEX ] TOTAL: {adminUsers.length}
                        </h2>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                    <tr className="border-b border-neutral-900 text-neutral-500 uppercase tracking-widest text-[9px]">
                                        <th className="pb-3 pr-2">USERNAME</th>
                                        <th className="pb-3 px-2">EMAIL</th>
                                        <th className="pb-3 px-2">CREATED</th>
                                        <th className="pb-3 text-right">DELETE</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {adminUsers.map((u) => (
                                        <tr key={u.id} className="border-b border-neutral-900/60 hover:bg-neutral-900/10">
                                            <td className="py-4 pr-2 font-bold text-white">{u.username}</td>
                                            <td className="py-4 px-2 text-neutral-400">{u.email}</td>
                                            <td className="py-4 px-2 text-neutral-500">{new Date(u.createdAt).toLocaleDateString()}</td>
                                            <td className="py-4 text-right">
                                                <button onClick={() => handleDeleteUser(u.id, u.username)}
                                                    className="px-2.5 py-1 text-[9px] border border-red-950 text-red-600 hover:text-red-500 hover:border-red-900 bg-red-950/10 transition-colors uppercase font-bold">
                                                    [ DELETE ]
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    {adminUsers.length === 0 && (
                                        <tr><td colSpan="4" className="py-12 text-center text-neutral-600 text-[10px] tracking-widest">[ NO USERS ]</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            ) : adminTab === "ORDERS" ? (
                <div className="flex flex-col bg-neutral-950 border border-neutral-900 p-6 relative">
                    <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-neutral-800"></div>
                    <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-neutral-800"></div>
                    <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-neutral-800"></div>
                    <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-neutral-800"></div>
                    <h2 className="text-xs tracking-[0.2em] font-bold text-neutral-400 mb-6 uppercase border-b border-neutral-900 pb-3 flex items-center justify-between">
                        <span>[ ORDER INDEX ] TOTAL: {adminOrders.length}</span>
                    </h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="border-b border-neutral-900 text-neutral-500 uppercase tracking-widest text-[9px]">
                                    <th className="pb-3 pr-2">ID</th>
                                    <th className="pb-3 px-2">CUSTOMER</th>
                                    <th className="pb-3 px-2">ITEMS</th>
                                    <th className="pb-3 px-2">TOTAL</th>
                                    <th className="pb-3 px-2">STATUS</th>
                                    <th className="pb-3 px-2">DATE</th>
                                    <th className="pb-3 text-right">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {adminOrders.map((o) => (
                                    <tr key={o.id} className="border-b border-neutral-900/60 hover:bg-neutral-900/10">
                                        <td className="py-4 pr-2 font-bold text-white">#{o.id}</td>
                                        <td className="py-4 px-2 text-neutral-400">{o.shippingDetails.name}</td>
                                        <td className="py-4 px-2 text-neutral-400">{o.items.length} item(s)</td>
                                        <td className="py-4 px-2 font-bold text-white font-mono">${o.total}</td>
                                        <td className="py-4 px-2">
                                            <select value={o.status} onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                                                className="bg-black border border-neutral-900 focus:border-red-900 focus:outline-none p-1 text-[9px] tracking-wider">
                                                <option value="pending">PENDING</option>
                                                <option value="processing">PROCESSING</option>
                                                <option value="shipped">SHIPPED</option>
                                                <option value="delivered">DELIVERED</option>
                                                <option value="cancelled">CANCELLED</option>
                                            </select>
                                        </td>
                                        <td className="py-4 px-2 text-neutral-500">{new Date(o.createdAt).toLocaleDateString()}</td>
                                        <td className="py-4 text-right">
                                            <button onClick={() => handleDeleteOrder(o.id)}
                                                className="px-2.5 py-1 text-[9px] border border-red-950 text-red-600 hover:text-red-500 hover:border-red-900 bg-red-950/10 transition-colors uppercase font-bold">
                                                [ DELETE ]
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {adminOrders.length === 0 && (
                                    <tr><td colSpan="7" className="py-12 text-center text-neutral-600 text-[10px] tracking-widest">[ NO ORDERS ]</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-5 bg-neutral-950 border border-neutral-900 p-6 rounded-none relative">
                        <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-red-500"></div>
                        <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-red-500"></div>
                        <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-red-500"></div>
                        <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-red-500"></div>
                        <h2 className="text-xs tracking-[0.2em] font-bold text-red-500 mb-6 uppercase border-b border-neutral-900 pb-3 flex items-center justify-between">
                            <span>[ REGISTER NEW SPECIMEN ]</span>
                            <span className="text-[9px] text-neutral-600">INPUT CONSOLE</span>
                        </h2>
                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label className="block text-[10px] text-neutral-500 tracking-widest mb-1.5 uppercase">SPECIMEN NAME</label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="e.g. TRIPLE LOGO WIDE HOODIE"
                                    className="w-full bg-black border border-neutral-900 focus:border-red-900 focus:outline-none p-3 text-xs tracking-wider placeholder:text-neutral-700"
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[10px] text-neutral-500 tracking-widest mb-1.5 uppercase">REFERENCE CODE</label>
                                    <input
                                        type="text"
                                        value={ref}
                                        onChange={(e) => setRef(e.target.value)}
                                        placeholder="CMNT-HD-TPL"
                                        className="w-full bg-black border border-neutral-900 focus:border-red-900 focus:outline-none p-3 text-xs tracking-wider placeholder:text-neutral-700"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] text-neutral-500 tracking-widest mb-1.5 uppercase">PRICE ($ USD)</label>
                                    <input
                                        type="number"
                                        value={price}
                                        onChange={(e) => setPrice(e.target.value)}
                                        placeholder="165"
                                        className="w-full bg-black border border-neutral-900 focus:border-red-900 focus:outline-none p-3 text-xs tracking-wider placeholder:text-neutral-700"
                                        required
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-[10px] text-neutral-500 tracking-widest mb-1.5 uppercase">SPECIMEN TYPE</label>
                                <select
                                    value={type}
                                    onChange={(e) => setType(e.target.value)}
                                    className="w-full bg-black border border-neutral-900 focus:border-red-900 focus:outline-none p-3 text-xs tracking-wider"
                                >
                                    <option value="hoodie">HOODIE</option>
                                    <option value="pants">PANTS</option>
                                    <option value="polo">POLO</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-[10px] text-neutral-500 tracking-widest mb-2 uppercase">SIZE DIRECTORY ALLOCATION</label>
                                <div className="flex flex-wrap gap-2">
                                    {Object.keys(sizes).map((size) => (
                                        <button
                                            key={size}
                                            type="button"
                                            onClick={() => handleSizeToggle(size)}
                                            className={`px-3 py-1.5 border text-[10px] font-bold tracking-wider transition-all ${
                                                sizes[size]
                                                    ? "bg-red-950/40 text-red-500 border-red-900"
                                                    : "bg-black text-neutral-600 border-neutral-900 hover:border-neutral-700"
                                            }`}
                                        >
                                            [{size}]
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <label className="block text-[10px] text-neutral-500 tracking-widest mb-1.5 uppercase">SPECIMEN GRAPHIC (PNG/JPG)</label>
                                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
                                <div
                                    onDragOver={handleDragOver}
                                    onDragLeave={handleDragLeave}
                                    onDrop={handleDrop}
                                    onClick={triggerFileSelect}
                                    className={`h-40 border border-dashed rounded-none flex flex-col items-center justify-center p-4 cursor-pointer transition-all ${
                                        isDragOver ? "border-red-500 bg-red-950/10" : imagePath ? "border-neutral-800 bg-neutral-900/10" : "border-neutral-900 hover:border-neutral-700 bg-black"
                                    }`}
                                >
                                    {uploading ? (
                                        <div className="flex flex-col items-center gap-2">
                                            <div className="h-6 w-6 border-2 border-neutral-800 border-t-red-500 rounded-full animate-spin"></div>
                                            <span className="text-[10px] text-neutral-400 tracking-widest uppercase">UPLOADING & REMOVING SOLID BACKGROUNDS...</span>
                                        </div>
                                    ) : imagePath ? (
                                        <div className="relative w-full h-full flex items-center justify-center gap-4">
                                            <img src={imagePath} alt="Uploaded Preview" className="h-full w-auto object-contain bg-neutral-950 border border-neutral-900 p-2" />
                                            <div className="text-left">
                                                <span className="text-[9px] text-green-500 font-bold block mb-1">UPLOAD COMPLETED</span>
                                                <span className="text-[9px] text-neutral-400 truncate max-w-[150px] block">{imagePath.split('/').pop()}</span>
                                                <button type="button" onClick={(e) => { e.stopPropagation(); setImagePath(""); }} className="text-[8px] text-red-500 underline mt-1 block hover:text-red-400">REMOVE PHOTO</button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-center">
                                            <span className="text-[10px] text-neutral-400 tracking-widest block mb-2">DRAG & DROP IMAGE FILE HERE</span>
                                            <span className="text-[9px] text-neutral-600 block">OR</span>
                                            <span className="text-[10px] text-red-500 border border-red-900 bg-red-950/20 px-3 py-1 mt-2 inline-block hover:bg-red-950/40">BROWSE LOCAL FILES</span>
                                        </div>
                                    )}
                                </div>
                                {uploadError && <span className="text-[9px] text-red-500 font-bold mt-1.5 block">{uploadError}</span>}
                            </div>
                            <button type="submit" className="w-full bg-red-600 hover:bg-red-700 text-white font-bold text-[10px] tracking-[0.2em] py-3.5 border border-red-500 transition-all uppercase flex items-center justify-center gap-2">
                                <span>DEPLOY SPECIMEN TO DIRECTORY</span>
                            </button>
                        </form>
                    </div>
                    <div className="lg:col-span-7 flex flex-col bg-neutral-950 border border-neutral-900 p-6 rounded-none relative">
                        <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-neutral-800"></div>
                        <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-neutral-800"></div>
                        <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-neutral-800"></div>
                        <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-neutral-800"></div>
                        <h2 className="text-xs tracking-[0.2em] font-bold text-neutral-400 mb-6 uppercase border-b border-neutral-900 pb-3 flex items-center justify-between">
                            <span>[ ACTIVE SPECIMEN INDEX ]</span>
                            <span className="text-[9px] text-neutral-600">TOTAL: {products.length} ENTRIES</span>
                        </h2>
                        <div className="overflow-x-auto flex-grow max-h-[550px] scrollbar-none">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                    <tr className="border-b border-neutral-900 text-neutral-500 uppercase tracking-widest text-[9px]">
                                        <th className="pb-3 pr-2">SPECIMEN</th>
                                        <th className="pb-3 px-2">REFERENCE</th>
                                        <th className="pb-3 px-2">PRICE</th>
                                        <th className="pb-3 px-2">SIZES</th>
                                        <th className="pb-3 text-right">PURGE</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <AnimatePresence initial={false}>
                                        {products.map((item) => (
                                            <motion.tr key={item.id} initial={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, x: -50, height: 0 }} transition={{ duration: 0.3 }} className="border-b border-neutral-900/60 hover:bg-neutral-900/10">
                                                <td className="py-4 pr-2 flex items-center gap-3">
                                                    <div className="h-10 w-10 bg-neutral-950 border border-neutral-900 flex-shrink-0 flex items-center justify-center p-1 relative overflow-hidden">
                                                        <img src={item.image} alt="" className="max-h-full max-w-full object-contain select-none" onError={(e) => { e.target.src = "/assets/brand/C-LOGO.png"; }} />
                                                    </div>
                                                    <div className="truncate max-w-[150px] md:max-w-[200px]">
                                                        <span className="font-bold block tracking-wider truncate text-white">{item.name}</span>
                                                        <span className="text-[9px] text-neutral-500 uppercase block mt-0.5">{item.type}</span>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-2 tracking-widest text-neutral-400">{item.ref}</td>
                                                <td className="py-4 px-2 font-bold text-white font-mono">${item.price}</td>
                                                <td className="py-4 px-2">
                                                    <div className="flex flex-wrap gap-1">
                                                        {item.sizes.map((s) => (
                                                            <span key={s} className="text-[8px] bg-neutral-900 px-1 border border-neutral-800 text-neutral-400">{s}</span>
                                                        ))}
                                                    </div>
                                                </td>
                                                <td className="py-4 text-right">
                                                    <button onClick={() => handleDelete(item.id, item.name)} className="px-2.5 py-1 text-[9px] border border-red-950 text-red-600 hover:text-red-500 hover:border-red-900 bg-red-950/10 transition-colors uppercase font-bold">[ PURGE ]</button>
                                                </td>
                                            </motion.tr>
                                        ))}
                                    </AnimatePresence>
                                    {products.length === 0 && (
                                        <tr><td colSpan="5" className="py-12 text-center text-neutral-600 text-[10px] tracking-widest">[ ARCHIVE VACANT ] - NO SPECIMENS REGISTERED</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
