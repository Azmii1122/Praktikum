import { useEffect, useState } from 'react';
import { api } from './lib/api';
import './App.css';

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(value);
}

function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      setLoading(true);
      setError('');
      try {
        const result = await api('/products', { signal: controller.signal });
        setProducts(Array.isArray(result?.data) ? result.data : []);
      } catch (err) {
        if (err.name === 'AbortError') {
          return;
        }
        setError(err.message || 'Gagal memuat daftar produk');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      controller.abort();
    };
  }, [reloadKey]);

  return (
    <main className="container">
      <header className="header">
        <h1>Toko Pakaian</h1>
        <p>Katalog Produk Pakaian</p>
      </header>

      {loading && <p className="status">Memuat produk...</p>}

      {!loading && error && (
        <div className="error-box" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setReloadKey((prev) => prev + 1)}>
            Coba Lagi
          </button>
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <p className="status">Belum ada produk tersedia.</p>
      )}

      {!loading && !error && products.length > 0 && (
        <ul className="product-list">
          {products.map((product) => (
            <li key={product.id} className="product-card">
              <h2>{product.nama}</h2>
              <p>Kategori: {product.kategori}</p>
              <p>Ukuran: {product.ukuran}</p>
              <p className="price">{formatRupiah(product.harga)}</p>
              <p>Stok: {product.stok}</p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

export default App;
