import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { api } from './api.js';

describe('api client', () => {
  const originalFetch = globalThis.fetch;
  const originalApiUrl = process.env.VITE_API_URL;
  const originalApiKey = process.env.VITE_API_KEY;

  beforeEach(() => {
    process.env.VITE_API_URL = 'http://localhost:3000/api';
    process.env.VITE_API_KEY = 'toko-pakaian-key';
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalApiUrl === undefined) {
      delete process.env.VITE_API_URL;
    } else {
      process.env.VITE_API_URL = originalApiUrl;
    }
    if (originalApiKey === undefined) {
      delete process.env.VITE_API_KEY;
    } else {
      process.env.VITE_API_KEY = originalApiKey;
    }
  });

  it('melempar Error dengan err.status dan pesan dari backend saat status 4xx/5xx', async () => {
    globalThis.fetch = async () => ({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Token tidak valid atau kedaluwarsa' })
    });

    await assert.rejects(
      () => api('/products'),
      (err) => {
        assert.ok(err instanceof Error);
        assert.equal(err.status, 401);
        assert.equal(err.message, 'Token tidak valid atau kedaluwarsa');
        return true;
      }
    );

    globalThis.fetch = async () => ({
      ok: false,
      status: 500,
      json: async () => ({ error: 'Internal server error' })
    });

    await assert.rejects(
      () => api('/products'),
      (err) => {
        assert.ok(err instanceof Error);
        assert.equal(err.status, 500);
        assert.equal(err.message, 'Internal server error');
        return true;
      }
    );
  });

  it('mengembalikan null saat respons berstatus 204', async () => {
    globalThis.fetch = async () => ({
      ok: true,
      status: 204,
      json: async () => {
        throw new Error('Tidak boleh memanggil json() untuk status 204');
      }
    });

    const result = await api('/products/1', { method: 'DELETE', token: 'jwt-token' });
    assert.equal(result, null);
  });

  it('hanya mengirim header Authorization: Bearer jika token diberikan', async () => {
    const capturedCalls = [];
    globalThis.fetch = async (url, options) => {
      capturedCalls.push({ url, options });
      return {
        ok: true,
        status: 200,
        json: async () => ({ data: [] })
      };
    };

    await api('/products');
    assert.equal(capturedCalls[0].url, 'http://localhost:3000/api/products');
    assert.equal(capturedCalls[0].options.headers['x-api-key'], 'toko-pakaian-key');
    assert.equal(capturedCalls[0].options.headers.Authorization, undefined);

    await api('/products', { token: 'rahasia-jwt' });
    assert.equal(capturedCalls[1].options.headers.Authorization, 'Bearer rahasia-jwt');
  });
});
