import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const PORT = Number(process.env.PORT || 4000);
const ADMIN_PIN = process.env.ADMIN_PIN || '2027';
// Valid event IDs across p1, p2, p3 templates
const VALID_EVENTS = ['haldi', 'garba', 'saatak', 'wedding', 'mehendi', 'sangeet', 'pheras', 'reception'];
const SEED_RSVPS = [
    {
        id: 'seed-p1-1',
        weddingSlug: 'aanya-vivaan',
        confirmationCode: 'AV-2027-1042',
        editToken: 'seed-token-1042',
        name: 'Priya & Rohan Mehta',
        phone: '+91 98251 33410',
        phoneNormalized: '9825133410',
        attending: 'yes',
        guests: 4,
        functions: ['haldi', 'garba', 'saatak', 'wedding'],
        familySide: 'bride',
        language: 'en',
        dietaryNotes: '2 Jain meals preferred',
        message: 'May your home forever glow with laughter, grace, and endless blessings. Counting down the days!',
        isPublicWish: true,
        source: 'web',
        createdAt: '2026-12-10T10:20:00.000Z',
        updatedAt: '2026-12-10T10:20:00.000Z',
    },
    {
        id: 'seed-p1-2',
        weddingSlug: 'aanya-vivaan',
        confirmationCode: 'AV-2027-1188',
        editToken: 'seed-token-1188',
        name: 'Kiranbhai & Snehaben Shah',
        phone: '+91 98790 22114',
        phoneNormalized: '9879022114',
        attending: 'yes',
        guests: 3,
        functions: ['garba', 'saatak', 'wedding'],
        familySide: 'groom',
        language: 'gu',
        message: 'Heartiest congratulations to both Malhotra and Desai families! Excited to dance Garba all night.',
        isPublicWish: true,
        source: 'qr',
        createdAt: '2026-12-12T15:10:00.000Z',
        updatedAt: '2026-12-12T15:10:00.000Z',
    },
    {
        id: 'seed-p1-3',
        weddingSlug: 'aanya-vivaan',
        confirmationCode: 'AV-2027-1205',
        editToken: 'seed-token-1205',
        name: 'Vikram & Anjali Joshi',
        phone: '+91 99099 77812',
        phoneNormalized: '9909977812',
        attending: 'yes',
        guests: 2,
        functions: ['haldi', 'wedding'],
        familySide: 'both',
        language: 'hi',
        message: 'Two wonderful souls finding home in each other. Wishing Aanya & Vivaan a lifetime of joy!',
        isPublicWish: true,
        source: 'web',
        createdAt: '2026-12-14T18:30:00.000Z',
        updatedAt: '2026-12-14T18:30:00.000Z',
    },
    {
        id: 'seed-p2-1',
        weddingSlug: 'rhea-kabir',
        confirmationCode: 'RK-2027-2041',
        editToken: 'seed-token-2041',
        name: 'Naina & Siddharth Kapoor',
        phone: '+91 98111 45201',
        phoneNormalized: '9811145201',
        attending: 'yes',
        guests: 2,
        functions: ['haldi', 'garba', 'saatak', 'wedding'],
        familySide: 'bride',
        language: 'en',
        message: 'Cannot wait to celebrate under the emerald palace arches of Udaipur with you two!',
        isPublicWish: true,
        source: 'web',
        createdAt: '2026-12-11T09:15:00.000Z',
        updatedAt: '2026-12-11T09:15:00.000Z',
    },
    {
        id: 'seed-p3-1',
        weddingSlug: 'meera-aarav',
        confirmationCode: 'MA-2027-3099',
        editToken: 'seed-token-3099',
        name: 'Ishaan & Kavya Sharma',
        phone: '+91 98290 66541',
        phoneNormalized: '9829066541',
        attending: 'yes',
        guests: 3,
        functions: ['haldi', 'garba', 'saatak', 'wedding'],
        familySide: 'both',
        language: 'en',
        message: 'Wishing Meera & Aarav a lotus-blooming life filled with calm mornings and vibrant festivities.',
        isPublicWish: true,
        source: 'web',
        createdAt: '2026-12-13T11:45:00.000Z',
        updatedAt: '2026-12-13T11:45:00.000Z',
    },
];
function ensureStore() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
        const initial = { rsvps: SEED_RSVPS };
        fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
        return initial;
    }
    try {
        return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
    }
    catch {
        return { rsvps: SEED_RSVPS };
    }
}
function writeStore(store) {
    const tmp = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmp, STORE_PATH);
}
function normalizePhone(phone) {
    const digits = phone.replace(/\D/g, '');
    return digits.length >= 10 ? digits.slice(-10) : digits;
}
function codePrefix(slug) {
    const parts = slug.split('-');
    if (parts.length >= 2)
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return 'RW';
}
function csvCell(val) {
    const str = String(val ?? '');
    const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${safe.replace(/"/g, '""')}"`;
}
// Zod validation schemas
const rsvpCreateSchema = z.object({
    weddingSlug: z.string().min(2).max(60).default('aanya-vivaan'),
    name: z.string().trim().min(2, 'Please enter your full name').max(120),
    phone: z
        .string()
        .trim()
        .refine((v) => v.replace(/\D/g, '').length >= 10, 'Enter a valid 10-digit mobile number'),
    attending: z.enum(['yes', 'no']),
    guests: z.coerce.number().int().min(0).max(20).default(1),
    functions: z.array(z.enum(VALID_EVENTS)).default([]),
    familySide: z.enum(['bride', 'groom', 'both']).default('both'),
    language: z.enum(['en', 'gu', 'hi']).default('en'),
    dietaryNotes: z.string().trim().max(300).optional(),
    message: z.string().trim().max(1000).optional(),
    isPublicWish: z.boolean().optional().default(true),
    source: z.enum(['web', 'qr', 'whatsapp']).optional().default('web'),
    honeypot: z.string().optional(),
});
// Simple HMAC session token for host portal
const SESSION_SECRET = crypto.randomBytes(24).toString('hex');
const signToken = (scope) => crypto.createHmac('sha256', SESSION_SECRET).update(scope).digest('hex');
function requireAdmin(req, res, next) {
    const auth = req.headers.authorization || '';
    const pin = req.headers['x-admin-pin'] || '';
    const token = auth.replace(/^Bearer\s+/i, '');
    const expected = signToken('host-admin');
    if (token === expected || pin === ADMIN_PIN) {
        next();
        return;
    }
    res.status(401).json({ success: false, error: 'Unauthorized. Invalid host session or PIN.' });
}
const app = express();
app.use(cors({
    origin: true,
    credentials: true,
}));
app.use(express.json({ limit: '100kb' }));
const palaceSlug = 'aarav-meera';
const palaceReply = z.object({
    id: z.string().regex(/^[a-f0-9]{32}$/),
    name: z.string().trim().min(1).max(80),
    coming: z.boolean(),
    guests: z.number().int().min(0).max(6),
    celebrations: z.array(z.string().trim().min(1).max(40)).max(10),
    meal: z.string().trim().max(40),
    note: z.string().trim().max(600),
});
function palaceShared(store) {
    return {
        blessings: store.lakePalace?.blessings ?? 0,
        wall: store.lakePalace?.wall ?? [],
        lamps: store.rsvps.filter(r => r.weddingSlug === palaceSlug && r.attending === 'yes').length,
    };
}
app.get('/api/p4/shared', (_req, res) => {
    res.json(palaceShared(ensureStore()));
});
app.post('/api/p4/reply', (req, res) => {
    const parsed = palaceReply.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid reply' });
        return;
    }
    const input = parsed.data;
    const store = ensureStore();
    const now = new Date().toISOString();
    const previous = store.rsvps.find(r => r.weddingSlug === palaceSlug && r.editToken === input.id);
    const record = {
        id: previous?.id ?? crypto.randomUUID(),
        weddingSlug: palaceSlug,
        confirmationCode: previous?.confirmationCode ?? `AM-2027-${crypto.randomInt(1000, 10000)}`,
        editToken: input.id,
        name: input.name, phone: '', phoneNormalized: '',
        attending: input.coming ? 'yes' : 'no',
        guests: input.coming ? Math.max(1, input.guests) : 0,
        functions: input.coming ? input.celebrations.map(c => c.toLowerCase()) : [],
        dietaryNotes: input.coming ? input.meal : '',
        message: input.note, isPublicWish: false,
        familySide: 'both', language: 'en', source: 'web',
        createdAt: previous?.createdAt ?? now, updatedAt: now,
    };
    if (previous)
        Object.assign(previous, record);
    else
        store.rsvps.unshift(record);
    writeStore(store);
    res.json(palaceShared(store));
});
app.post('/api/p4/wish', (req, res) => {
    const wish = z.string().trim().min(1).max(140).safeParse(req.body?.text);
    if (!wish.success) {
        res.status(400).json({ error: 'Invalid wish' });
        return;
    }
    const store = ensureStore();
    const palace = store.lakePalace ??= { blessings: 0, wall: [] };
    palace.wall.unshift(wish.data);
    palace.wall.length = Math.min(12, palace.wall.length);
    writeStore(store);
    res.json(palaceShared(store));
});
app.post('/api/p4/blessings', (req, res) => {
    const count = z.number().int().positive().safeParse(req.body?.count);
    if (!count.success) {
        res.status(400).json({ error: 'Invalid count' });
        return;
    }
    const store = ensureStore();
    const palace = store.lakePalace ??= { blessings: 0, wall: [] };
    palace.blessings += Math.min(60, count.data);
    writeStore(store);
    res.json(palaceShared(store));
});
// Health check
app.get('/api/health', (_req, res) => {
    const store = ensureStore();
    res.json({
        ok: true,
        service: 'royal-wedding-rsvp-api',
        totalRecords: store.rsvps.length,
        timestamp: new Date().toISOString(),
    });
});
// Public: submit or upsert RSVP by normalized phone within weddingSlug
app.post('/api/rsvps', (req, res) => {
    const parsed = rsvpCreateSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({
            success: false,
            error: parsed.error.issues[0]?.message || 'Invalid RSVP submission.',
            issues: parsed.error.issues,
        });
        return;
    }
    const input = parsed.data;
    if (input.honeypot && input.honeypot.trim().length > 0) {
        res.status(200).json({ success: true, data: null });
        return;
    }
    const store = ensureStore();
    const phoneNormalized = normalizePhone(input.phone);
    const now = new Date().toISOString();
    const guestsCount = input.attending === 'no' ? 0 : Math.max(1, input.guests);
    const functions = input.attending === 'no' ? [] : input.functions;
    const existingIdx = store.rsvps.findIndex((r) => r.weddingSlug === input.weddingSlug && r.phoneNormalized === phoneNormalized);
    let record;
    let statusCode = 201;
    if (existingIdx >= 0) {
        statusCode = 200;
        const prev = store.rsvps[existingIdx];
        record = {
            ...prev,
            name: input.name,
            phone: input.phone,
            attending: input.attending,
            guests: guestsCount,
            functions,
            familySide: input.familySide,
            language: input.language,
            dietaryNotes: input.dietaryNotes || '',
            message: input.message || '',
            isPublicWish: Boolean(input.isPublicWish && input.message?.trim()),
            updatedAt: now,
        };
        store.rsvps[existingIdx] = record;
    }
    else {
        const code = `${codePrefix(input.weddingSlug)}-2027-${crypto.randomInt(1000, 9999)}`;
        record = {
            id: crypto.randomUUID(),
            weddingSlug: input.weddingSlug,
            confirmationCode: code,
            editToken: crypto.randomBytes(16).toString('hex'),
            name: input.name,
            phone: input.phone,
            phoneNormalized,
            attending: input.attending,
            guests: guestsCount,
            functions,
            familySide: input.familySide,
            language: input.language,
            dietaryNotes: input.dietaryNotes || '',
            message: input.message || '',
            isPublicWish: Boolean(input.isPublicWish && input.message?.trim()),
            source: input.source,
            createdAt: now,
            updatedAt: now,
        };
        store.rsvps.unshift(record);
    }
    writeStore(store);
    const { phoneNormalized: _hidden, ...publicRecord } = record;
    res.status(statusCode).json({ success: true, data: publicRecord });
});
// Public: fetch approved wishes (NO phone numbers / PII exposed!)
app.get('/api/wishes', (req, res) => {
    const slug = String(req.query.weddingSlug || 'aanya-vivaan');
    const store = ensureStore();
    const wishes = store.rsvps
        .filter((r) => r.weddingSlug === slug && r.isPublicWish && r.message && r.message.trim().length > 0)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 30)
        .map((r) => ({
        id: r.id,
        name: r.name,
        familySide: r.familySide,
        message: r.message || '',
        createdAt: r.createdAt,
    }));
    res.json({ success: true, data: wishes });
});
// Admin: login via PIN
app.post('/api/admin/login', (req, res) => {
    const pin = String(req.body?.pin || '').trim();
    if (pin !== ADMIN_PIN) {
        res.status(401).json({ success: false, error: 'Incorrect host PIN. Default demo PIN is 2027.' });
        return;
    }
    res.json({ success: true, token: signToken('host-admin') });
});
// Admin: stats aggregated per weddingSlug
app.get('/api/admin/stats', requireAdmin, (req, res) => {
    const slug = String(req.query.weddingSlug || 'aanya-vivaan');
    const store = ensureStore();
    const rows = store.rsvps.filter((r) => r.weddingSlug === slug);
    const byEvent = { haldi: 0, garba: 0, saatak: 0, wedding: 0 };
    const bySide = { bride: 0, groom: 0, both: 0 };
    let totalGuests = 0;
    let attendingResponses = 0;
    let declinedResponses = 0;
    for (const r of rows) {
        if (r.attending === 'yes') {
            attendingResponses++;
            totalGuests += r.guests;
            bySide[r.familySide] += r.guests;
            for (const ev of r.functions) {
                byEvent[ev] = (byEvent[ev] || 0) + r.guests;
            }
        }
        else {
            declinedResponses++;
        }
    }
    res.json({
        success: true,
        data: {
            totalSubmissions: rows.length,
            attendingResponses,
            declinedResponses,
            totalGuests,
            byEvent,
            bySide,
        },
    });
});
// Admin: list RSVPs with optional filters
app.get('/api/admin/rsvps', requireAdmin, (req, res) => {
    const slug = String(req.query.weddingSlug || 'aanya-vivaan');
    const search = String(req.query.search || '').trim().toLowerCase();
    const attending = String(req.query.attending || '');
    const eventFilter = String(req.query.event || '');
    const store = ensureStore();
    const rows = store.rsvps
        .filter((r) => r.weddingSlug === slug)
        .filter((r) => (!attending ? true : r.attending === attending))
        .filter((r) => (!eventFilter ? true : r.functions.includes(eventFilter)))
        .filter((r) => !search
        ? true
        : r.name.toLowerCase().includes(search) ||
            r.phone.toLowerCase().includes(search) ||
            r.confirmationCode.toLowerCase().includes(search))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    res.json({ success: true, data: rows });
});
// Admin: toggle public wish visibility
app.patch('/api/admin/rsvps/:id', requireAdmin, (req, res) => {
    const store = ensureStore();
    const row = store.rsvps.find((r) => r.id === req.params.id);
    if (!row) {
        res.status(404).json({ success: false, error: 'RSVP not found.' });
        return;
    }
    if (typeof req.body?.isPublicWish === 'boolean') {
        row.isPublicWish = req.body.isPublicWish;
    }
    row.updatedAt = new Date().toISOString();
    writeStore(store);
    res.json({ success: true, data: row });
});
// Admin: delete entry
app.delete('/api/admin/rsvps/:id', requireAdmin, (req, res) => {
    const store = ensureStore();
    const next = store.rsvps.filter((r) => r.id !== req.params.id);
    if (next.length === store.rsvps.length) {
        res.status(404).json({ success: false, error: 'RSVP not found.' });
        return;
    }
    store.rsvps = next;
    writeStore(store);
    res.json({ success: true });
});
// Admin: CSV export (Excel-safe & formula-injection protected)
app.get('/api/admin/rsvps/export.csv', requireAdmin, (req, res) => {
    const slug = String(req.query.weddingSlug || 'aanya-vivaan');
    const store = ensureStore();
    const rows = store.rsvps.filter((r) => r.weddingSlug === slug);
    const header = [
        'Confirmation Code',
        'Guest Name',
        'Mobile',
        'Status',
        'Guests Count',
        'Side',
        'Events',
        'Dietary Notes',
        'Blessing / Message',
        'Public Wish',
        'Updated At',
    ];
    const lines = [
        header.map(csvCell).join(','),
        ...rows.map((r) => [
            r.confirmationCode,
            r.name,
            r.phone,
            r.attending.toUpperCase(),
            r.guests,
            r.familySide.toUpperCase(),
            r.functions.join(' | '),
            r.dietaryNotes || '',
            r.message || '',
            r.isPublicWish ? 'YES' : 'NO',
            r.updatedAt,
        ]
            .map(csvCell)
            .join(',')),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${slug}-rsvps.csv"`);
    res.send(lines.join('\r\n'));
});
app.listen(PORT, () => {
    console.log(`Royal Wedding RSVP API running on http://localhost:${PORT} (demo admin PIN: ${ADMIN_PIN})`);
});
