import { Link } from 'react-router-dom';
import { formatINR } from '../api';
import ProductImage from './ProductImage';

export default function ProductCard({ product }) {
  return (
    <Link to={`/products/${product.slug}`} className="card product-card">
      <ProductImage src={product.image} alt={product.name} />
      <div className="product-card-body">
        <span className="eyebrow">{product.category}</span>
        <h3>{product.name}</h3>
        <div className="product-card-foot">
          <strong className="price">{formatINR(product.price)}</strong>
          {product.stock === 0 ? (
            <span className="tag tag-red">Out of stock</span>
          ) : product.stock <= 5 ? (
            <span className="tag tag-amber">Only {product.stock} left</span>
          ) : (
            <span className="tag tag-green">In stock</span>
          )}
        </div>
      </div>
    </Link>
  );
}
