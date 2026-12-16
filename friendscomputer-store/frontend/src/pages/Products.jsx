import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import ProductCard from '../components/ProductCard';

export default function Products() {
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [data, setData] = useState({ items: [], page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const sort = params.get('sort') || 'newest';
  const page = Number(params.get('page') || 1);

  useEffect(() => {
    api('/categories', { auth: false }).then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({ page, limit: 12, sort });
    if (q) qs.set('q', q);
    if (category) qs.set('category', category);
    api(`/products?${qs}`, { auth: false })
      .then((d) => {
        setData(d);
        setError('');
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [q, category, sort, page]);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  const title = categories.find((c) => c.slug === category)?.name || (q ? `Results for “${q}”` : 'All products');

  return (
    <div className="container page shop">
      <aside className="filters card">
        <h3>Categories</h3>
        <button className={`filter ${!category ? 'active' : ''}`} onClick={() => update({ category: '' })}>
          All products
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            className={`filter ${category === c.slug ? 'active' : ''}`}
            onClick={() => update({ category: c.slug })}
          >
            {c.name} <span className="muted small">({c.product_count})</span>
          </button>
        ))}
      </aside>

      <section>
        <div className="section-head">
          <div>
            <h1 className="page-title">{title}</h1>
            <p className="muted">{data.total} products</p>
          </div>
          <label className="sort">
            Sort by{' '}
            <select value={sort} onChange={(e) => update({ sort: e.target.value })}>
              <option value="newest">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="name">Name</option>
            </select>
          </label>
        </div>

        {error && <p className="alert">{error}</p>}
        {loading ? (
          <p className="muted">Loading products…</p>
        ) : data.items.length === 0 ? (
          <div className="empty card">
            <p>No products match your search.</p>
          </div>
        ) : (
          <div className="product-grid">
            {data.items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}

        {data.pages > 1 && (
          <nav className="pagination" aria-label="Pages">
            <button className="btn btn-ghost" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>
              ← Previous
            </button>
            <span>
              Page {data.page} of {data.pages}
            </span>
            <button className="btn btn-ghost" disabled={page >= data.pages} onClick={() => update({ page: page + 1 })}>
              Next →
            </button>
          </nav>
        )}
      </section>
    </div>
  );
}
