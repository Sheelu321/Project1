import { useEffect, useState } from 'react';
import { api, formatINR, uploadProductImage } from '../../api';
import AdminNav from '../../components/AdminNav';

const BLANK = { id: null, name: '', categoryId: '', price: '', stock: '', description: '', specsText: '', isActive: true };

// Specs are edited as "Key: Value" lines and stored as JSON
const specsToText = (specs) =>
  specs && typeof specs === 'object' ? Object.entries(specs).map(([k, v]) => `${k}: ${v}`).join('\n') : '';
const textToSpecs = (text) =>
  Object.fromEntries(
    text
      .split('\n')
      .map((line) => line.split(/:(.*)/s).map((s) => s && s.trim()))
      .filter(([k, v]) => k && v)
  );

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  const load = () => api('/admin/products').then(setProducts).catch((e) => setError(e.message));

  useEffect(() => {
    load();
    api('/admin/categories').then(setCategories).catch((e) => setError(e.message));
  }, []);

  const edit = (p) =>
    setForm({
      id: p.id,
      name: p.name,
      categoryId: p.category_id,
      price: p.price,
      stock: p.stock,
      description: p.description || '',
      specsText: specsToText(p.specs),
      isActive: Boolean(p.is_active),
    });

  const editing = form?.id ? products.find((p) => p.id === form.id) : null;

  const save = async (e) => {
    e.preventDefault();
    setError('');
    const body = {
      name: form.name,
      categoryId: Number(form.categoryId),
      price: Number(form.price),
      stock: Number(form.stock),
      description: form.description,
      specs: textToSpecs(form.specsText),
      isActive: form.isActive,
    };
    try {
      const saved = form.id
        ? await api(`/admin/products/${form.id}`, { method: 'PUT', body })
        : await api('/admin/products', { method: 'POST', body });
      await load();
      setForm({ ...form, id: saved.id }); // stay open so images can be added
    } catch (err) {
      setError(err.message);
    }
  };

  const upload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length || !form?.id) return;
    setUploading(true);
    setError('');
    try {
      for (const file of files) await uploadProductImage(form.id, file);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const removeImage = async (imageId) => {
    if (!window.confirm('Delete this image from S3?')) return;
    try {
      await api(`/admin/images/${imageId}`, { method: 'DELETE' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const deactivate = async (p) => {
    if (!window.confirm(`Hide "${p.name}" from the store?`)) return;
    try {
      await api(`/admin/products/${p.id}`, { method: 'DELETE' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  return (
    <div className="container page">
      <div className="section-head">
        <h1 className="page-title">Products</h1>
        <button className="btn" onClick={() => setForm({ ...BLANK, categoryId: categories[0]?.id || '' })}>
          + New product
        </button>
      </div>
      <AdminNav />
      {error && <p className="alert">{error}</p>}

      {form && (
        <div className="card">
          <form className="form grid-2" onSubmit={save}>
            <h3 className="span-2">{form.id ? `Edit product #${form.id}` : 'New product'}</h3>
            <label className="span-2">Name<input required {...field('name')} /></label>
            <label>
              Category
              <select required {...field('categoryId')}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>Price (₹)<input type="number" min="0" step="0.01" required {...field('price')} /></label>
            <label>Stock<input type="number" min="0" step="1" required {...field('stock')} /></label>
            <label className="checkbox">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
              Visible in store
            </label>
            <label className="span-2">Description<textarea rows={3} {...field('description')} /></label>
            <label className="span-2">
              Specifications <span className="muted small">(one per line, e.g. RAM: 16 GB)</span>
              <textarea rows={4} {...field('specsText')} />
            </label>
            <div className="span-2 row-actions">
              <button className="btn">Save product</button>
              <button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>Close</button>
            </div>
          </form>

          {form.id && (
            <div className="images-panel">
              <h3>Images <span className="muted small">(JPG, PNG or WEBP, up to 5 MB, stored in S3)</span></h3>
              <div className="image-grid">
                {editing?.images.map((img) => (
                  <figure key={img.id}>
                    {img.url ? <img src={img.url} alt={img.alt} /> : <div className="product-image placeholder">No URL</div>}
                    <figcaption className="muted small">{img.key}</figcaption>
                    <button className="link-button danger" onClick={() => removeImage(img.id)}>Delete</button>
                  </figure>
                ))}
              </div>
              <label className="btn btn-ghost upload">
                {uploading ? 'Uploading…' : 'Upload images'}
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={upload} disabled={uploading} />
              </label>
            </div>
          )}
        </div>
      )}

      <div className="card table-wrap">
        <table className="table">
          <thead>
            <tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Images</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.name}</strong><br /><span className="muted small">#{p.id}</span></td>
                <td>{p.category}</td>
                <td>{formatINR(p.price)}</td>
                <td className={p.stock <= 5 ? 'text-red' : ''}>{p.stock}</td>
                <td>{p.images.length}</td>
                <td>{p.is_active ? <span className="tag tag-green">Live</span> : <span className="tag">Hidden</span>}</td>
                <td className="actions">
                  <button className="link-button" onClick={() => edit(p)}>Edit</button>
                  {Boolean(p.is_active) && <button className="link-button danger" onClick={() => deactivate(p)}>Hide</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
