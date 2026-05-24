import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { exec } from 'child_process';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DOTENV_PATH = path.join(__dirname, '.env');
if (fs.existsSync(DOTENV_PATH)) {
    const envLines = fs.readFileSync(DOTENV_PATH, 'utf8').split(/\r?\n/);
    envLines.forEach((line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) return;
        const separatorIndex = trimmed.indexOf('=');
        if (separatorIndex === -1) return;

        const key = trimmed.slice(0, separatorIndex).trim();
        let value = trimmed.slice(separatorIndex + 1).trim();
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1);
        }
        if (process.env[key] === undefined) {
            process.env[key] = value;
        }
    });
}

const app = express();
const PORT = 5001;
const adminSessions = new Set();

const DPO_BASE_URL = process.env.DPO_BASE_URL || 'https://payments.dpo.co.ke/hosted/pay';
const DPO_MERCHANT_ID = process.env.DPO_MERCHANT_ID || '';
const DPO_SERVICE_ID = process.env.DPO_SERVICE_ID || '';
const DPO_MAC_KEY = process.env.DPO_MAC_KEY || '';
const DPO_RETURN_URL = process.env.DPO_RETURN_URL || 'http://localhost:5173/';
const DPO_CANCEL_URL = process.env.DPO_CANCEL_URL || 'http://localhost:5173/';
const dpoTransactions = new Map();

const computeDpoHash = ({ orderId, amount, currency, payerEmail }) => {
    const payload = `${DPO_MERCHANT_ID}${DPO_SERVICE_ID}${orderId}${amount}${currency}${payerEmail}${DPO_MAC_KEY}`;
    return crypto.createHash('sha1').update(payload).digest('hex');
};

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASS || ''
    }
});

const sendOrderConfirmationEmail = async (order) => {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.log('SMTP not configured, skipping email');
        return;
    }
    try {
        await transporter.sendMail({
            from: process.env.SMTP_FROM || '"CEMENTED" <noreply@cemented.com>',
            to: order.shippingDetails.email,
            subject: `ORDER #${order.id} CONFIRMED`,
            text: `ORDER #${order.id} CONFIRMED\n\nRecipient: ${order.shippingDetails.name}\nAddress: ${order.shippingDetails.address}, ${order.shippingDetails.city}\nTotal: $${order.total}\n\nThank you for your purchase!`
        });
    } catch (e) {
        console.error('Email error:', e);
    }
};

const USERS_JSON_PATH = path.join(__dirname, 'src/data/users.json');

const hashPassword = (password) => {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
    return `${salt}:${hash}`;
};

const verifyPassword = (password, stored) => {
    const [salt, hash] = stored.split(':');
    const verify = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
    return hash === verify;
};

const readUsers = () => {
    try {
        if (!fs.existsSync(USERS_JSON_PATH)) return [];
        return JSON.parse(fs.readFileSync(USERS_JSON_PATH, 'utf8'));
    } catch (e) { return []; }
};

const writeUsers = (users) => {
    try {
        const dir = path.dirname(USERS_JSON_PATH);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(USERS_JSON_PATH, JSON.stringify(users, null, 4), 'utf8');
        return true;
    } catch (e) { return false; }
};

// Seed default admin if no users exist
if (!fs.existsSync(USERS_JSON_PATH) || readUsers().length === 0) {
    const defaultUser = {
        id: 1,
        username: process.env.ADMIN_USERNAME || 'admin',
        email: process.env.ADMIN_EMAIL || 'admin@cemented.com',
        password: hashPassword(process.env.ADMIN_PASSWORD || 'cemented-admin'),
        createdAt: new Date().toISOString()
    };
    writeUsers([defaultUser]);
}

app.use(express.json());

const PRODUCTS_JSON_PATH = path.join(__dirname, 'src/data/products.json');
const ORDERS_JSON_PATH = path.join(__dirname, 'src/data/orders.json');

// Helper to read products
const readProducts = () => {
    try {
        if (!fs.existsSync(PRODUCTS_JSON_PATH)) {
            return [];
        }
        const data = fs.readFileSync(PRODUCTS_JSON_PATH, 'utf8');
        return JSON.parse(data);
    } catch (e) {
        console.error('Error reading products JSON:', e);
        return [];
    }
};

// Helper to write products
const writeProducts = (products) => {
    try {
        const dir = path.dirname(PRODUCTS_JSON_PATH);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        fs.writeFileSync(PRODUCTS_JSON_PATH, JSON.stringify(products, null, 4), 'utf8');
        return true;
    } catch (e) {
        console.error('Error writing products JSON:', e);
        return false;
    }
};

const readOrders = () => {
    try {
        if (!fs.existsSync(ORDERS_JSON_PATH)) return [];
        return JSON.parse(fs.readFileSync(ORDERS_JSON_PATH, 'utf8'));
    } catch (e) { return []; }
};

const writeOrders = (orders) => {
    try {
        const dir = path.dirname(ORDERS_JSON_PATH);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(ORDERS_JSON_PATH, JSON.stringify(orders, null, 4), 'utf8');
        return true;
    } catch (e) { return false; }
};

// Configure Multer storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const dest = path.join(__dirname, 'public/assets/products');
        if (!fs.existsSync(dest)) {
            fs.mkdirSync(dest, { recursive: true });
        }
        cb(null, dest);
    },
    filename: function (req, file, cb) {
        const ext = path.extname(file.originalname);
        const name = path.basename(file.originalname, ext)
            .toUpperCase()
            .replace(/[^A-Z0-9-]/g, '_');
        cb(null, `${name}_${Date.now()}.png`); // Always save as png so transparency works
    }
});

const upload = multer({ storage: storage });

const requireAdmin = (req, res, next) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';

    if (!token || !adminSessions.has(token)) {
        return res.status(401).json({ error: 'Admin authentication required' });
    }

    next();
};

// API Endpoints
app.get('/api/products', (req, res) => {
    res.json(readProducts());
});

app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;
    const login = (username || '').trim().toLowerCase();

    const users = readUsers();
    const user = users.find(u =>
        u.username.toLowerCase() === login || u.email.toLowerCase() === login
    );

    if (!user || !verifyPassword(password, user.password)) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    adminSessions.add(token);

    res.json({ token, user: { id: user.id, username: user.username, email: user.email } });
});

app.post('/api/admin/logout', requireAdmin, (req, res) => {
    const token = req.headers.authorization.slice(7);
    adminSessions.delete(token);
    res.json({ success: true });
});

app.get('/api/admin/users', requireAdmin, (req, res) => {
    const users = readUsers().map(({ password, ...u }) => u);
    res.json(users);
});

app.post('/api/admin/users', requireAdmin, (req, res) => {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
        return res.status(400).json({ error: 'Username, email, and password are required' });
    }

    const users = readUsers();
    if (users.find(u => u.username.toLowerCase() === username.toLowerCase())) {
        return res.status(409).json({ error: 'Username already exists' });
    }
    if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
        return res.status(409).json({ error: 'Email already exists' });
    }

    const nextId = users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1;
    const newUser = {
        id: nextId,
        username: username.trim(),
        email: email.trim().toLowerCase(),
        password: hashPassword(password),
        createdAt: new Date().toISOString()
    };

    users.push(newUser);
    if (writeUsers(users)) {
        const { password: _, ...safe } = newUser;
        res.status(201).json(safe);
    } else {
        res.status(500).json({ error: 'Failed to save user' });
    }
});

app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
    const id = parseInt(req.params.id);
    let users = readUsers();

    if (users.length <= 1) {
        return res.status(400).json({ error: 'Cannot delete the last admin user' });
    }

    const exists = users.find(u => u.id === id);
    if (!exists) return res.status(404).json({ error: 'User not found' });

    users = users.filter(u => u.id !== id);
    if (writeUsers(users)) {
        res.json({ success: true });
    } else {
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

// Order endpoints
app.get('/api/admin/orders', requireAdmin, (req, res) => {
    res.json(readOrders());
});

app.post('/api/orders', (req, res) => {
    const { items, shippingDetails, total } = req.body;
    if (!items || !shippingDetails || !total) {
        return res.status(400).json({ error: 'Missing required fields' });
    }
    const orders = readOrders();
    const nextId = orders.length > 0 ? Math.max(...orders.map(o => o.id)) + 1 : 1;
    const newOrder = {
        id: nextId,
        items,
        shippingDetails,
        total,
        status: 'pending',
        createdAt: new Date().toISOString()
    };
    orders.push(newOrder);
    if (writeOrders(orders)) {
        sendOrderConfirmationEmail(newOrder);
        res.status(201).json(newOrder);
    } else {
        res.status(500).json({ error: 'Failed to save order' });
    }
});

app.post('/api/create-dpo-transaction', (req, res) => {
    if (!DPO_MERCHANT_ID || !DPO_SERVICE_ID || !DPO_MAC_KEY) {
        return res.status(500).json({ error: 'DPO Pay is not configured on the server' });
    }

    const { cart, shippingDetails, subtotal, shipping, tax, total } = req.body;
    if (!cart || !shippingDetails || !subtotal || !total) {
        return res.status(400).json({ error: 'Missing required checkout information' });
    }

    const orderId = `DPO-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const amount = parseFloat(total).toFixed(2);
    const currency = 'USD';
    const payerEmail = shippingDetails.email || '';
    const payerName = shippingDetails.name || 'Customer';

    const hash = computeDpoHash({ orderId, amount, currency, payerEmail });
    const transactionId = crypto.randomBytes(16).toString('hex');

    dpoTransactions.set(transactionId, {
        orderId,
        amount,
        currency,
        payerEmail,
        payerName,
        shippingDetails,
        cart,
        total,
        shipping,
        tax,
        hash,
    });

    const serverOrigin = `${req.protocol}://${req.get('host')}`;
    res.json({ checkoutPath: `${serverOrigin}/dpo-checkout?tx=${transactionId}` });
});

app.get('/dpo-checkout', (req, res) => {
    const tx = req.query.tx;
    if (!tx || !dpoTransactions.has(tx)) {
        return res.status(404).send('DPO transaction not found');
    }

    const transaction = dpoTransactions.get(tx);
    const formFields = {
        merchant_id: DPO_MERCHANT_ID,
        service_id: DPO_SERVICE_ID,
        transaction_id: transaction.orderId,
        amount: transaction.amount,
        currency: transaction.currency,
        payer_email: transaction.payerEmail,
        payer_name: transaction.payerName,
        return_url: DPO_RETURN_URL,
        cancel_url: DPO_CANCEL_URL,
        description: `CEMENTED STORE order ${transaction.orderId}`,
        hash: transaction.hash,
    };

    const inputs = Object.entries(formFields)
        .map(([key, value]) => `<input type="hidden" name="${key}" value="${value}" />`)
        .join('\n');

    return res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Redirecting to DPO Pay</title>
</head>
<body>
  <p>Redirecting to DPO Pay...</p>
  <form id="dpoForm" method="post" action="${DPO_BASE_URL}">
    ${inputs}
  </form>
  <script>document.getElementById('dpoForm').submit();</script>
</body>
</html>`);
});

app.post('/api/calculate-shipping-tax', (req, res) => {
    const { subtotal, city } = req.body;
    if (!subtotal) {
        return res.status(400).json({ error: 'Subtotal is required' });
    }

    // Simple shipping calculation: $10 base + $5 per item
    const baseShipping = 10;
    const shipping = baseShipping;

    // Simple tax calculation: 10% tax
    const taxRate = 0.10;
    const tax = Math.round(subtotal * taxRate * 100) / 100;

    const total = subtotal + shipping + tax;

    res.json({ shipping, tax, total });
});

app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
    const id = parseInt(req.params.id);
    const { status } = req.body;
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
    }
    let orders = readOrders();
    const order = orders.find(o => o.id === id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    order.status = status;
    order.updatedAt = new Date().toISOString();
    if (writeOrders(orders)) {
        res.json(order);
    } else {
        res.status(500).json({ error: 'Failed to update order' });
    }
});

app.delete('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const id = parseInt(req.params.id);
    let orders = readOrders();
    const exists = orders.find(o => o.id === id);
    if (!exists) return res.status(404).json({ error: 'Order not found' });
    orders = orders.filter(o => o.id !== id);
    if (writeOrders(orders)) {
        res.json({ success: true });
    } else {
        res.status(500).json({ error: 'Failed to delete order' });
    }
});

app.post('/api/products', requireAdmin, (req, res) => {
    const products = readProducts();
    const newProduct = req.body;
    
    // Auto-increment ID
    const nextId = products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
    newProduct.id = nextId;
    
    products.push(newProduct);
    if (writeProducts(products)) {
        res.status(201).json(newProduct);
    } else {
        res.status(500).json({ error: 'Failed to write product data' });
    }
});

app.delete('/api/products/:id', requireAdmin, (req, res) => {
    const id = parseInt(req.params.id);
    let products = readProducts();
    const exists = products.find(p => p.id === id);
    
    if (!exists) {
        return res.status(404).json({ error: 'Product not found' });
    }
    
    products = products.filter(p => p.id !== id);
    if (writeProducts(products)) {
        res.json({ success: true, message: `Product ${id} deleted` });
    } else {
        res.status(500).json({ error: 'Failed to delete product' });
    }
});

// Image Upload Endpoint
app.post('/api/upload', requireAdmin, upload.single('image'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No image file provided' });
    }
    
    const filePath = req.file.path;
    const webPath = `/assets/products/${req.file.filename}`;
    
    // Run the background removal python script on the uploaded file
    exec(`python remove_background_single.py "${filePath}"`, (error, stdout, stderr) => {
        if (error) {
            console.error('Background removal error:', error);
        } else {
            console.log('Background removal output:', stdout.trim());
        }
        res.json({ imagePath: webPath });
    });
});

// Serve Vite production build if available
const DIST_PATH = path.join(__dirname, 'dist');
app.use(express.static(DIST_PATH));

app.listen(PORT, () => {
    console.log(`CEMENTED local API server running on http://localhost:${PORT}`);
}).on('error', (err) => {
    console.error('Server error:', err);
});
