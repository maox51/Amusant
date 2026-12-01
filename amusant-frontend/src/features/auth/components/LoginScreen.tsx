import Icon from '../../../components/Icon';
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
    <div className="login-wrapper login-page">
      <section className="login-showcase">
        <div className="showcase-brand"><span className="brand-mark"><Icon name="logo" /></span> Amusant</div>
        <div className="showcase-content">
          <div className="eyebrow">TECNOLOGÍA PARA SALAS DE JUEGO</div>
          <h1>Control operativo.<br />Lecturas con precisión.</h1>
          <p>Centralice el registro de contadores, las evidencias fotográficas y la administración de sus salas.</p>
          <div className="showcase-visual" aria-hidden="true"><div className="scan-target"><Icon name="scan" /></div><div className="visual-caption">REGISTRO DE CONTADORES</div><div className="visual-meters"><span>COIN IN</span><span>COIN OUT</span><span>JACKPOT</span></div></div>
        </div>
        <div className="showcase-footer">AMUSANT · GESTIÓN OPERATIVA</div>
      </section>
      <div className="login-card">
        <div className="login-header">
          <div className="brand-logo"><Icon name="logo" /></div>
          <h2>Bienvenido</h2>
          <p>Ingrese sus credenciales para acceder a la plataforma.</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          {error && <div className="login-error-alert">{error}</div>}

          <div className="form-group">
            <label htmlFor="username">Usuario</label>
            <input
              id="username" autoComplete="username"
              type="text"
              placeholder="Ingrese su usuario"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password" autoComplete="current-password"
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
          <p>© Amusant · Plataforma de control operativo</p>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;