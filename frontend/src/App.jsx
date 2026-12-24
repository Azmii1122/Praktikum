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
  const [token, setToken] = useState('');
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user');
  const [authMessage, setAuthMessage] = useState('');
  const [authError, setAuthError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      setLoading(true);
      setError('');
      try {
        const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
        const result = await api(`/products${query}`, {
          token: token || undefined,
          signal: controller.signal
        });
        setProducts(Array.isArray(result?.data) ? result.data : []);
      } catch (err) {
        if (err.name === 'AbortError') {
          return;
        }
        setProducts([]);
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
  }, [reloadKey, token, search]);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setAuthError('');
    setAuthMessage('');
    try {
      if (authMode === 'register') {
        await api('/auth/register', {
          method: 'POST',
          body: { username, password, role }
        });
        setAuthMessage('Registrasi berhasil. Silakan login.');
        setAuthMode('login');
      } else {
        const res = await api('/auth/login', {
          method: 'POST',
          body: { username, password }
        });
        setToken(res.token);
        setUser(res.user);
        setUsername('');
        setPassword('');
      }
    } catch (err) {
      setAuthError(err.message || 'Autentikasi gagal');
    }
  }

  function handleLogout() {
    setToken('');
    setUser(null);
    setSearch('');
  }

  return (
    <main className="container">
      <header className="header">
        <div>
          <h1>Toko Pakaian</h1>
          <p>Katalog Produk Pakaian</p>
        </div>
        {user && (
          <div className="user-bar">
            <span>
              {user.username} ({user.role})
            </span>
            <button type="button" onClick={handleLogout}>
              Keluar
            </button>
          </div>
        )}
      </header>

      {!token && (
        <section className="auth-card">
          <div className="auth-tabs">
            <button
              type="button"
              className={authMode === 'login' ? 'active' : ''}
              onClick={() => {
                setAuthMode('login');
                setAuthError('');
                setAuthMessage('');
              }}
            >
              Login
            </button>
            <button
              type="button"
              className={authMode === 'register' ? 'active' : ''}
              onClick={() => {
                setAuthMode('register');
                setAuthError('');
                setAuthMessage('');
              }}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="auth-form">
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {authMode === 'register' && (
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            )}
            <button type="submit">{authMode === 'login' ? 'Masuk' : 'Daftar'}</button>
          </form>

          {authMessage && <p className="info-text">{authMessage}</p>}
          {authError && <p className="error-text">{authError}</p>}
        </section>
      )}

      {token && (
        <div className="search-bar">
          <input
            type="text"
            placeholder="Cari nama produk..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      )}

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
