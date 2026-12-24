const express = require('express');
const { apiKey, verifyToken, adminOnly } = require('../middleware/auth');
const validateProduct = require('../middleware/validateProduct');

const router = express.Router();

const products = [
  { id: 1, nama: 'Kemeja Flanel Kotak', kategori: 'Atasan', ukuran: 'L', harga: 185000, stok: 15 },
  { id: 2, nama: 'Celana Chino Slim Fit', kategori: 'Bawahan', ukuran: '32', harga: 245000, stok: 10 },
  { id: 3, nama: 'Jaket Denim Oversize', kategori: 'Luaran', ukuran: 'XL', harga: 350000, stok: 8 }
];

let nextId = 4;

router.use(apiKey, verifyToken);

router.get('/', (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const rawPage = parseInt(req.query.page, 10);
  const rawLimit = parseInt(req.query.limit, 10);

  const page = Number.isNaN(rawPage) || rawPage < 1 ? 1 : rawPage;
  const limit = Number.isNaN(rawLimit) ? 5 : Math.min(50, Math.max(1, rawLimit));

  const filtered = search
    ? products.filter((item) => item.nama.toLowerCase().includes(search))
    : products;

  const total = filtered.length;
  const totalPages = Math.ceil(total / limit);
  const start = (page - 1) * limit;
  const data = filtered.slice(start, start + limit);

  res.json({ page, limit, total, totalPages, data });
});

router.get('/:id', (req, res, next) => {
  const id = Number(req.params.id);
  const product = products.find((item) => item.id === id);
  if (!product) {
    return next({ status: 404, message: 'Produk tidak ditemukan' });
  }
  res.json(product);
});

router.post('/', adminOnly, validateProduct, (req, res) => {
  const { nama, kategori = '', ukuran = '', harga, stok = 0 } = req.body;
  const newProduct = {
    id: nextId++,
    nama: nama.trim(),
    kategori,
    ukuran,
    harga,
    stok
  };
  products.push(newProduct);
  res.status(201).json(newProduct);
});

router.put('/:id', adminOnly, validateProduct, (req, res, next) => {
  const id = Number(req.params.id);
  const product = products.find((item) => item.id === id);
  if (!product) {
    return next({ status: 404, message: 'Produk tidak ditemukan' });
  }

  const { nama, kategori, ukuran, harga, stok } = req.body;
  product.nama = nama.trim();
  if (kategori !== undefined) product.kategori = kategori;
  if (ukuran !== undefined) product.ukuran = ukuran;
  product.harga = harga;
  if (stok !== undefined) product.stok = stok;

  res.status(200).json(product);
});

router.delete('/:id', adminOnly, (req, res, next) => {
  const id = Number(req.params.id);
  const index = products.findIndex((item) => item.id === id);
  if (index === -1) {
    return next({ status: 404, message: 'Produk tidak ditemukan' });
  }
  products.splice(index, 1);
  res.status(204).end();
});

module.exports = router;
