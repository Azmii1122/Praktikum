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
  const [namaBaru, setNamaBaru] = useState('');
  const [kategoriBaru, setKategoriBaru] = useState('');
  const [ukuranBaru, setUkuranBaru] = useState('');
  const [hargaBaru, setHargaBaru] = useState('');
  const [stokBaru, setStokBaru] = useState('');
  const [adminError, setAdminError] = useState('');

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
        setAuthMessage('Registrasi berhasil. Silakan login dengan akun tersebut.');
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

  async function handleCreateProduct(e) {
    e.preventDefault();
    setAdminError('');
    try {
      await api('/products', {
        method: 'POST',
        token,
        body: {
          nama: namaBaru,
          kategori: kategoriBaru,
          ukuran: ukuranBaru,
          harga: Number(hargaBaru),
          stok: stokBaru === '' ? 0 : Number(stokBaru)
        }
      });
      setNamaBaru('');
      setKategoriBaru('');
      setUkuranBaru('');
      setHargaBaru('');
      setStokBaru('');
      setReloadKey((prev) => prev + 1);
    } catch (err) {
      setAdminError(err.message || 'Gagal menambahkan produk');
    }
  }

  async function handleDeleteProduct(id) {
    setAdminError('');
    try {
      await api(`/products/${id}`, {
        method: 'DELETE',
        token
      });
      setReloadKey((prev) => prev + 1);
    } catch (err) {
      setAdminError(err.message || 'Gagal menghapus produk');
    }
  }

  function handleLogout() {
    setToken('');
    setUser(null);
    setSearch('');
    setAdminError('');
  }

  return (
    <div className="page">
      <header className="navbar">
        <div className="navbar-inner">
          <div className="brand">
            <div className="brand-mark">TP</div>
            <div>
              <h1>Toko Pakaian</h1>
              <p>Katalog Fashion Modern</p>
            </div>
          </div>

          {user && (
            <div className="user-bar">
              <span className="user-badge">
                {user.username}
                <span className="role-pill">{user.role}</span>
              </span>
              <button type="button" className="btn-outline" onClick={handleLogout}>
                Keluar
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="container">
        {!token && (
          <section className="auth-card">
            <div className="auth-header">
              <div>
                <h2>{authMode === 'login' ? 'Masuk ke Akun' : 'Buat Akun Baru'}</h2>
                <p>Silakan Register lalu Login untuk mengakses katalog produk.</p>
              </div>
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
            </div>

            <form onSubmit={handleAuthSubmit} className="auth-form">
              <input
                type="text"
                className="input-field"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
              <input
                type="password"
                className="input-field"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              {authMode === 'register' && (
                <select
                  className="input-field"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              )}
              <button type="submit" className="btn-primary">
                {authMode === 'login' ? 'Masuk' : 'Daftar'}
              </button>
            </form>

            {authMessage && <p className="info-text">{authMessage}</p>}
            {authError && <p className="error-text">{authError}</p>}
          </section>
        )}

        {user?.role === 'admin' && (
          <section className="admin-card">
            <h2>Tambah Produk Baru</h2>
            <form onSubmit={handleCreateProduct} className="admin-form">
              <input
                type="text"
                className="input-field"
                placeholder="Nama produk"
                value={namaBaru}
                onChange={(e) => setNamaBaru(e.target.value)}
                required
              />
              <input
                type="text"
                className="input-field"
                placeholder="Kategori"
                value={kategoriBaru}
                onChange={(e) => setKategoriBaru(e.target.value)}
              />
              <input
                type="text"
                className="input-field"
                placeholder="Ukuran (S/M/L/XL)"
                value={ukuranBaru}
                onChange={(e) => setUkuranBaru(e.target.value)}
              />
              <input
                type="number"
                className="input-field"
                placeholder="Harga"
                min="0"
                value={hargaBaru}
                onChange={(e) => setHargaBaru(e.target.value)}
                required
              />
              <input
                type="number"
                className="input-field"
                placeholder="Stok"
                min="0"
                value={stokBaru}
                onChange={(e) => setStokBaru(e.target.value)}
              />
              <button type="submit" className="btn-primary">
                Tambah
              </button>
            </form>
            {adminError && <p className="error-text">{adminError}</p>}
          </section>
        )}

        <div className="toolbar">
          <h2>Daftar Produk</h2>
          {token && (
            <input
              type="text"
              className="input-field search-input"
              placeholder="Cari nama produk..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          )}
        </div>

        {loading && <div className="status-box">Memuat produk...</div>}

        {!loading && error && (
          <div className="error-box" role="alert">
            <p>{error}</p>
            <button
              type="button"
              className="btn-danger"
              onClick={() => setReloadKey((prev) => prev + 1)}
            >
              Coba Lagi
            </button>
          </div>
        )}

        {!loading && !error && products.length === 0 && (
          <div className="status-box">Belum ada produk tersedia.</div>
        )}

        {!loading && !error && products.length > 0 && (
          <ul className="product-list">
            {products.map((product) => (
              <li key={product.id} className="product-card">
                <div>
                  <div className="product-badges">
                    <span className="badge-category">{product.kategori || 'Umum'}</span>
                    <span className="badge-size">Ukuran {product.ukuran || '-'}</span>
                  </div>
                  <h3>{product.nama}</h3>
                </div>
                <div className="product-footer">
                  <div>
                    <p className="price">{formatRupiah(product.harga)}</p>
                    <p className="stock">Stok tersedia: {product.stok}</p>
                  </div>
                  {user?.role === 'admin' && (
                    <button
                      type="button"
                      className="btn-delete"
                      onClick={() => handleDeleteProduct(product.id)}
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}

export default App;
