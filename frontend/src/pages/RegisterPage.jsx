import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/register', form);
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.message || 'Registrasi gagal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <form onSubmit={handleSubmit} style={styles.card}>
        <h2 style={styles.title}>Daftar ProjectFlow</h2>
        {error && <p style={styles.error}>{error}</p>}

        <label style={styles.label}>Nama Lengkap</label>
        <input
          type="text"
          required
          style={styles.input}
          placeholder="Budi Santoso"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />

        <label style={styles.label}>Email</label>
        <input
          type="email"
          required
          style={styles.input}
          placeholder="budi@projectflow.com"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />

        <label style={styles.label}>Password</label>
        <input
          type="password"
          required
          style={styles.input}
          placeholder="Minimal 6 karakter"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />

        <button type="submit" disabled={loading} style={styles.button}>
          {loading ? 'Memproses...' : 'Daftar'}
        </button>

        <p style={styles.footer}>
          Sudah punya akun? <Link to="/login">Masuk di sini</Link>
        </p>
      </form>
    </div>
  );
}

const styles = {
  container: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', fontFamily: 'sans-serif' },
  card: { background: '#fff', padding: '2rem', borderRadius: '12px', width: '100%', maxWidth: '380px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' },
  title: { margin: '0 0 1.25rem', textAlign: 'center', color: '#0f172a' },
  label: { display: 'block', fontSize: '0.875rem', marginBottom: '0.35rem', color: '#334155', fontWeight: '600' },
  input: { width: '100%', padding: '0.65rem', marginBottom: '1rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' },
  button: { width: '100%', padding: '0.75rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' },
  error: { background: '#fee2e2', color: '#b91c1c', padding: '0.6rem', borderRadius: '6px', fontSize: '0.875rem', marginBottom: '1rem' },
  footer: { textAlign: 'center', marginTop: '1rem', fontSize: '0.875rem', color: '#475569' },
};