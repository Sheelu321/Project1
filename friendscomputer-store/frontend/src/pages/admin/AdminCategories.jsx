import { useEffect, useState } from 'react';
import { api } from '../../api';
import AdminNav from '../../components/AdminNav';

export default function AdminCategories() {
  const [list, setList] = useState([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const load = () => api('/admin/categories').then(setList).catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  const add = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api('/admin/categories', { method: 'POST', body: { name } });
      setName('');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggle = async (c) => {
    try {
      await api(`/admin/categories/${c.id}`, { method: 'PUT', body: { name: c.name, isActive: !c.is_active } });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const rename = async (c) => {
    const next = window.prompt('New category name', c.name);
    if (!next || next === c.name) return;
    try {
      await api(`/admin/categories/${c.id}`, { method: 'PUT', body: { name: next, isActive: Boolean(c.is_active) } });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container page">
      <h1 className="page-title">Categories</h1>
      <AdminNav />
      {error && <p className="alert">{error}</p>}
      <form className="card inline-form" onSubmit={add}>
        <input placeholder="New category name" required value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn">Add category</button>
      </form>
      <div className="card table-wrap">
        <table className="table">
          <thead><tr><th>Name</th><th>Slug</th><th>Status</th><th /></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td className="muted">{c.slug}</td>
                <td>{c.is_active ? <span className="tag tag-green">Active</span> : <span className="tag">Hidden</span>}</td>
                <td className="actions">
                  <button className="link-button" onClick={() => rename(c)}>Rename</button>
                  <button className="link-button" onClick={() => toggle(c)}>{c.is_active ? 'Hide' : 'Show'}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
