import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import ProductCard from '../components/ProductCard';

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [latest, setLatest] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/categories', { auth: false }).then(setCategories).catch((e) => setError(e.message));
    api('/products?limit=8&sort=newest', { auth: false })
      .then((d) => setLatest(d.items))
      .catch((e) => setError(e.message));
  }, []);

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div>
            <p className="eyebrow light">Computers · Phones · Accessories</p>
            <h1>Everything for your desk and pocket, in one store.</h1>
            <p className="hero-text">
              Desktops, laptops, mobile phones, monitors and genuine spare parts, with fast delivery across India.
            </p>
            <div className="hero-actions">
              <Link to="/products" className="btn btn-large">Shop all products</Link>
              <Link to="/products?category=laptops" className="btn btn-large btn-ghost">Browse laptops</Link>
            </div>
          </div>
        </div>
      </section>

      <div className="container page">
        {error && <p className="alert">{error}</p>}

        <section>
          <h2 className="section-title">Shop by category</h2>
          <div className="category-grid">
            {categories.map((c) => (
              <Link key={c.id} to={`/products?category=${c.slug}`} className="card category-card">
                <strong>{c.name}</strong>
                <span className="muted small">{c.product_count} products</span>
              </Link>
            ))}
          </div>
        </section>

        <section>
          <div className="section-head">
            <h2 className="section-title">New arrivals</h2>
            <Link to="/products">View all →</Link>
          </div>
          <div className="product-grid">
            {latest.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
