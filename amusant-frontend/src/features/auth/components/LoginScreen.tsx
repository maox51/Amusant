import React, { useState } from 'react';
import { useLogin } from '../hooks/useLogin';

const LoginScreen: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const { handleLoginSubmit, loading, error } = useLogin();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return;
    
    await handleLoginSubmit(username, password);
  };

  return (
    <div className="login-wrapper">
      <div className="login-card">
        <div className="login-header">
          <div className="brand-logo">A</div>
          <h2>Amusant</h2>
          <p>Sistema de levantamiento de contadores automatizado</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          {error && <div className="login-error-alert">{error}</div>}

          <div className="form-group">
            <label htmlFor="username">Usuario Interno</label>
            <input
              id="username"
              type="text"
              placeholder="Ej: alberto"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <button type="submit" className="btn-login" disabled={loading}>
            {loading ? 'Validando Credenciales...' : 'Ingresar al Sistema'}
          </button>
        </form>
        
        <div className="login-footer">
          <p>© 2026 Conexión Segura TLS 1.3</p>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;