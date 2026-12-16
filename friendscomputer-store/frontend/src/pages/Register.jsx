import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../state';

export default function Register() {
  const { register } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await register(form.name, form.email, form.password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  return (
    <div className="container page auth">
      <form className="card form" onSubmit={submit}>
        <h1>Create your account</h1>
        <label>
          Full name
          <input required autoComplete="name" {...field('name')} />
        </label>
        <label>
          Email
          <input type="email" required autoComplete="email" {...field('email')} />
        </label>
        <label>
          Password <span className="muted small">(at least 8 characters)</span>
          <input type="password" required minLength={8} autoComplete="new-password" {...field('password')} />
        </label>
        {error && <p className="alert">{error}</p>}
        <button className="btn btn-large" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
        <p className="muted">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}
