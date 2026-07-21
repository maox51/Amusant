import React, { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginScreen from './features/auth/components/LoginScreen';
import RoomSelector from './features/rooms/components/RoomSelector';
import MachineList from './features/rooms/components/MachineList';
import ReadingForm from './features/readings/components/ReadingForm';
import UserManagement from './features/admin/components/userManagement';
import './index.css';

const MainAppContent: React.FC = () => {
  const { isAuthenticated, loading, logout, user } = useAuth();
  
  // Estado para la pestaña activa (Operaciones vs Administración)
  const [activeTab, setActiveTab] = useState<'OPERATIONS' | 'USERS'>('OPERATIONS');

  // Estados del flujo operativo
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [selectedMachineId, setSelectedMachineId] = useState<number | null>(null);

  if (loading) {
    return <div className="login-wrapper">Cargando módulos de seguridad...</div>;
  }

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';

  return (
    <main style={{ padding: '1.5rem 2rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* BARRA SUPERIOR / NAVBAR */}
      <header className="admin-header" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '24px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '22px' }}>Amusant System</h1>
          <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '13px' }}>
            Usuario: <strong>{user?.first_name || user?.username}</strong> 
            <span className={`role-badge ${user?.role?.toLowerCase()}`} style={{ marginLeft: '8px' }}>
              {user?.role}
            </span>
          </p>
        </div>

        {/* Pestañas de Navegación Exclusivas para ADMIN */}
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {isAdmin && (
            <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '4px', borderRadius: '8px', border: '1px solid var(--border-color)', display: 'flex', gap: '4px' }}>
              <button 
                onClick={() => { setActiveTab('OPERATIONS'); setSelectedMachineId(null); }}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  background: activeTab === 'OPERATIONS' ? 'var(--primary)' : 'transparent',
                  color: 'white',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '13px'
                }}
              >
                🎰 Salas y Máquinas
              </button>
              <button 
                onClick={() => setActiveTab('USERS')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  background: activeTab === 'USERS' ? 'var(--primary)' : 'transparent',
                  color: 'white',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '13px'
                }}
              >
                👥 Gestión Usuarios
              </button>
            </div>
          )}

          <button 
            onClick={logout} 
            style={{ 
              padding: '8px 16px', 
              backgroundColor: 'rgba(244, 63, 94, 0.15)', 
              border: '1px solid rgba(244, 63, 94, 0.3)', 
              borderRadius: '6px', 
              color: 'var(--danger)', 
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '13px'
            }}
          >
            Cerrar Sesión
          </button>
        </div>
      </header>

      {/* CONTENIDO SEGÚN LA PESTAÑA SELECCIONADA */}
      {activeTab === 'USERS' && isAdmin ? (
        // Pestaña de Gestión de Usuarios
        <UserManagement />
      ) : (
        // Pestaña de Operaciones (Flujo de 3 Niveles)
        <>
          {selectedRoomId && selectedMachineId ? (
            <ReadingForm 
              machineId={selectedMachineId}
              onBack={() => setSelectedMachineId(null)}
              onSuccess={() => setSelectedMachineId(null)}
            />
          ) : !selectedRoomId ? (
            <RoomSelector onSelectRoom={(id) => setSelectedRoomId(id)} />
          ) : (
            <MachineList 
              roomId={selectedRoomId} 
              onBack={() => setSelectedRoomId(null)} 
              onSelectMachine={(machineId) => setSelectedMachineId(machineId)}
            />
          )}
        </>
      )}
    </main>
  );
};

function App() {
  return (
    <AuthProvider>
      <Toaster 
        position="top-right"
        toastOptions={{
          style: {
            background: '#161b26',
            color: '#f8fafc',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '8px',
          },
        }}
      />
      <MainAppContent />
    </AuthProvider>
  );
}

export default App;
