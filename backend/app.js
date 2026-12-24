const fs = require('fs');
const path = require('path');

for (const envPath of [
  path.join(__dirname, '.env'),
  path.join(__dirname, '..', '.env'),
  path.join(process.cwd(), '.env')
]) {
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx === -1) continue;
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  }
}

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { apiKey } = require('./middleware/auth');
const productsRouter = require('./routes/products');

const app = express();
const users = [];
let nextUserId = 1;

app.use(express.json());

app.use((req, res, next) => {
  const allowedOrigin = process.env.CORS_ORIGIN || '';
  if (allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-api-key');
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  next();
});

app.post('/api/auth/register', apiKey, async (req, res, next) => {
  try {
    const { username, password, role } = req.body;
    if (!username || !password) {
      return next({ status: 400, message: 'Username dan password wajib diisi' });
    }
    const existing = users.find((u) => u.username === username);
    if (existing) {
      return next({ status: 409, message: 'Username sudah terdaftar' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = {
      id: nextUserId++,
      username,
      password: hashedPassword,
      role: role === 'admin' ? 'admin' : 'user'
    };
    users.push(user);
    res.status(201).json({ id: user.id, username: user.username, role: user.role });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/login', apiKey, async (req, res, next) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return next({ status: 401, message: 'Username atau password salah' });
    }
    const user = users.find((u) => u.username === username);
    if (!user) {
      return next({ status: 401, message: 'Username atau password salah' });
    }
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return next({ status: 401, message: 'Username atau password salah' });
    }
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    res.status(200).json({
      token,
      user: { id: user.id, username: user.username, role: user.role }
    });
  } catch (err) {
    next(err);
  }
});

app.use('/api/products', productsRouter);

const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir));

app.get(/^(?!\/api).*/, (req, res, next) => {
  res.sendFile(path.join(publicDir, 'index.html'), (err) => {
    if (err) next();
  });
});

app.use((err, req, res, next) => {
  const status = err.status || 500;
  const message = err.message || 'Terjadi kesalahan pada server';
  res.status(status).json({ message });
});

if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`Server berjalan di http://localhost:${port}`);
  });
}

module.exports = app;
