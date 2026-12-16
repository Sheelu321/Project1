import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, formatINR } from '../api';
import { useApp } from '../state';
import ProductImage from '../components/ProductImage';

export default function ProductDetail() {
  const { slug } = useParams();
  const { user, setCartCount } = useApp();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [active, setActive] = useState(0);
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/products/${slug}`, { auth: false })
      .then((p) => {
        setProduct(p);
        setActive(0);
      })
      .catch((e) => setError(e.message));
  }, [slug]);

  const addToCart = async () => {
    if (!user) return navigate('/login', { state: { from: `/products/${slug}` } });
    setMessage('');
    setError('');
    try {
      const cart = await api('/cart/items', { method: 'POST', body: { productId: product.id, quantity: qty } });
      setCartCount(cart.count);
      setMessage('Added to your cart.');
    } catch (e) {
      setError(e.message);
    }
  };

  if (error && !product) return <div className="container page"><p className="alert">{error}</p></div>;
  if (!product) return <div className="container page"><p className="muted">Loading…</p></div>;

  const specs = product.specs && typeof product.specs === 'object' ? Object.entries(product.specs) : [];

  return (
    <div className="container page">
      <p className="breadcrumb">
        <Link to="/products">Shop</Link> / <Link to={`/products?category=${product.category_slug}`}>{product.category}</Link>
      </p>
      <div className="detail">
        <div className="gallery">
          <ProductImage src={product.images[active]?.url} alt={product.name} className="gallery-main" />
          {product.images.length > 1 && (
            <div className="thumbs">
              {product.images.map((img, i) => (
                <button key={img.id} className={i === active ? 'thumb active' : 'thumb'} onClick={() => setActive(i)}>
                  <ProductImage src={img.url} alt={img.alt || product.name} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="detail-info">
          <span className="eyebrow">{product.category}</span>
          <h1>{product.name}</h1>
          <p className="price price-large">{formatINR(product.price)}</p>
          <p className="muted small">Inclusive of all taxes</p>
          <p>{product.description}</p>

          {product.stock > 0 ? (
            <div className="buy-row">
              <label>
                Qty{' '}
                <select value={qty} onChange={(e) => setQty(Number(e.target.value))}>
                  {Array.from({ length: Math.min(product.stock, 10) }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </label>
              <button className="btn btn-large" onClick={addToCart}>Add to cart</button>
            </div>
          ) : (
            <p className="tag tag-red">Out of stock</p>
          )}
          {message && (
            <p className="success">
              {message} <Link to="/cart">Go to cart →</Link>
            </p>
          )}
          {error && <p className="alert">{error}</p>}

          {specs.length > 0 && (
            <>
              <h3>Specifications</h3>
              <table className="specs">
                <tbody>
                  {specs.map(([k, v]) => (
                    <tr key={k}>
                      <th>{k}</th>
                      <td>{String(v)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
