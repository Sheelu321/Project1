import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../state';

export default function Navbar() {
  const { user, logout, cartCount } = useApp();
  const [q, setQ] = useState('');
  const navigate = useNavigate();

  const search = (e) => {
    e.preventDefault();
    navigate(q.trim() ? `/products?q=${encodeURIComponent(q.trim())}` : '/products');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">FC</span>
          <span>
            FriendsComputer<span className="brand-dot">.store</span>
          </span>
        </Link>

        <form className="search" onSubmit={search} role="search">
          <input
            type="search"
            placeholder="Search laptops, phones, monitors…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search products"
          />
          <button type="submit" className="btn">Search</button>
        </form>

        <nav className="nav-links">
          <NavLink to="/products">Shop</NavLink>
          {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
          {user ? (
            <>
              <NavLink to="/orders">Orders</NavLink>
              <NavLink to="/cart" className="cart-link">
                Cart {cartCount > 0 && <span className="badge">{cartCount}</span>}
              </NavLink>
              <button
                className="link-button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <Link to="/register" className="btn btn-small">Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
