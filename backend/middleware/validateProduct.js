function validateProduct(req, res, next) {
  const { nama, harga, stok } = req.body;
  const errors = [];

  if (typeof nama !== 'string' || nama.trim().length < 3) {
    errors.push('Nama produk wajib berupa string minimal 3 karakter');
  }

  if (typeof harga !== 'number' || Number.isNaN(harga) || harga < 0) {
    errors.push('Harga wajib berupa angka >= 0');
  }

  if (stok !== undefined && (typeof stok !== 'number' || Number.isNaN(stok) || stok < 0)) {
    errors.push('Stok harus berupa angka >= 0');
  }

  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  next();
}

module.exports = validateProduct;
