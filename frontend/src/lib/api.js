export async function api(path, { method = 'GET', body, token, signal } = {}) {
  const baseUrl =
    import.meta.env?.VITE_API_URL ??
    (typeof process !== 'undefined' ? process.env.VITE_API_URL : '') ??
    '';
  const apiKey =
    import.meta.env?.VITE_API_KEY ??
    (typeof process !== 'undefined' ? process.env.VITE_API_KEY : '') ??
    '';

  const headers = {
    'x-api-key': apiKey
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const options = {
    method,
    headers,
    signal
  };

  if (body !== undefined) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${baseUrl}${path}`, options);

  if (!response.ok) {
    let errorData = null;
    try {
      errorData = await response.json();
    } catch {
      errorData = null;
    }
    const message =
      errorData?.error || errorData?.message || `Permintaan gagal dengan status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}
