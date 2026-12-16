// Small fetch wrapper: adds the JWT, parses JSON and turns API errors into exceptions.

const TOKEN_KEY = 'fc_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = tokenStore.get();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

/**
 * Admin image upload in three steps:
 * 1. ask the backend for a presigned S3 PUT URL,
 * 2. PUT the file straight to S3 from the browser,
 * 3. save the S3 key against the product.
 */
export async function uploadProductImage(productId, file) {
  const { url, key } = await api('/admin/uploads', {
    method: 'POST',
    body: { productId, fileName: file.name, contentType: file.type, size: file.size },
  });
  const put = await fetch(url, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
  if (!put.ok) throw new Error('Upload to S3 failed. Check the bucket CORS settings.');
  return api(`/admin/products/${productId}/images`, { method: 'POST', body: { key, altText: file.name } });
}

export const formatINR = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
