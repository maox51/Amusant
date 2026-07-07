import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginScreen from './features/auth/components/LoginScreen';
import RoomSelector from './features/rooms/components/RoomSelector';
import './index.css';

const MainAppContent: React.FC = () => {
  const { isAuthenticated, loading, logout, user } = useAuth();

  if (loading) {
    return <div className="login-wrapper">Cargando módulos de seguridad...</div>;
  }

  // If you are not authenticated, React locks the system and displays the login prompt imperatively.
  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  return (
    <main style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Sistema de Gestión Amusant</h1>
          <p style={{ color: '#8a8f9e', margin: 0 }}>
            Bienvenido, <strong>{user?.first_name || user?.username}</strong> ({user?.role})
          </p>
        </div>
        <button 
          onClick={logout}
          style={{ padding: '8px 16px', backgroundColor: '#ef5350', border: 'none', borderRadius: '4px', color: 'white', cursor: 'pointer' }}
        >
          Cerrar Sesión
        </button>
      </div>
      <hr style={{ borderColor: '#2e344a', margin: '2rem 0' }} />
      
      
      <RoomSelector onSelectRoom={(id) => console.log('Sala ID:', id)} />
    </main>
  );
};

function App() {
  return (
    <AuthProvider>
      <MainAppContent />
    </AuthProvider>
  );
}

export default App;
