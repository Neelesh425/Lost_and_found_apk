// server.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); // Serve images
app.use(express.static(path.join(__dirname))); // Serve frontend

// MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/lostfound', { useNewUrlParser: true, useUnifiedTopology: true })
    .then(() => console.log('MongoDB connected'))
    .catch(err => console.error(err));

// Schemas
const userSchema = new mongoose.Schema({
    email: { type: String, unique: true, required: true },
    password: { type: String, required: true }
});
const User = mongoose.model('User', userSchema);

const itemSchema = new mongoose.Schema({
    type: { type: String, enum: ['lost', 'found'], required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    date: { type: Date, required: true },
    image: String,
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userEmail: String
});
const Item = mongoose.model('Item', itemSchema);

// Multer for uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + path.extname(file.originalname))
});
const upload = multer({ storage });

// Routes
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

app.post('/api/auth/register', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email.endsWith('@dec.edu.in')) return res.status(400).json({ error: 'College email required' });
        const hashed = await bcrypt.hash(password, 10);
        const user = new User({ email, password: hashed });
        await user.save();
        res.json({ user: { id: user._id, email } });
    } catch (err) {
        res.status(400).json({ error: 'Registration failed' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        res.json({ user: { id: user._id, email } });
    } catch (err) {
        res.status(500).json({ error: 'Login failed' });
    }
});

app.get('/api/items', async (req, res) => {
    const { type } = req.query;
    const items = await Item.find({ type }).populate('userId', 'email').sort({ date: -1 });
    res.json(items.map(i => ({ ...i.toObject(), userEmail: i.userId.email })));
});

app.post('/api/items', upload.single('image'), async (req, res) => {
    try {
        const { type, title, description, date, userId } = req.body;
        const user = await User.findById(userId);
        const item = new Item({
            type,
            title,
            description,
            date,
            image: req.file ? `/uploads/${req.file.filename}` : null,
            userId,
            userEmail: user.email
        });
        await item.save();
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Post failed' });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});