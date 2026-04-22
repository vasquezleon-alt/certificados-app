import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
        const res = await api.post('/login', { username, password });
        // Guardar token y usuario
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('username', res.data.username);
        // Redirigir al dashboard
        navigate('/dashboard');
    } catch (err) {
        setError(err.response?.data?.error || 'Error al iniciar sesión');
    } finally {
        setLoading(false);
    }
  };

  const handleSetup = async () => {
    try {
        const res = await api.post('/setup');
        alert(res.data.message);
    } catch(e) {
        alert('Error en setup inicial');
    }
  }

  return (
    <div className="app-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
      <div className="glass-panel fade-in" style={{ width: '100%', maxWidth: '400px', padding: '3rem' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '2rem', color: 'var(--primary-color)' }}>Inicia Sesión</h2>
        
        {error && <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.2)', color: '#fca5a5', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', textAlign: 'center' }}>{error}</div>}

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label>Usuario</label>
            <input 
              type="text" 
              className="form-control" 
              value={username} 
              onChange={(e) => setUsername(e.target.value)} 
              required
            />
          </div>

          <div className="form-group">
            <label>Contraseña</label>
            <input 
              type="password" 
              className="form-control" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }} disabled={loading}>
            {loading ? 'Entrando...' : 'Ingresar al Panel'}
          </button>
        </form>


      </div>
    </div>
  );
}

export default Login;
