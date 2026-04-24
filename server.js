const express = require('express');
const session = require('express-session');
const path = require('path');
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
    secret: 'smartpark_super_secret_key',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const userRoutes = require('./routes/user');

app.use('/auth', authRoutes);
app.use('/admin', adminRoutes);
app.use('/user', userRoutes);

// Page routes
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'views/landing.html')));
app.get('/login', (req, res) => res.sendFile(path.join(__dirname, 'views/login.html')));
app.get('/register', (req, res) => res.sendFile(path.join(__dirname, 'views/register.html')));
app.get('/dashboard', (req, res) => res.sendFile(path.join(__dirname, 'views/user-dashboard.html')));
app.get('/admin-dashboard', (req, res) => res.sendFile(path.join(__dirname, 'views/admin-dashboard.html')));

app.get('/session-user', (req, res) => {
    if (req.session.user) res.json({ user: req.session.user });
    else res.status(401).json({ error: 'Not logged in' });
});

const PORT = 3000;
app.listen(PORT, () => console.log(`✅ SmartPark running at http://localhost:${PORT}`));
app.get("/test-db", async (req, res) => {
  try {
    const data = await YourModel.find(); // MongoDB example
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});