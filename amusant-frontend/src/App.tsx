import React, { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginScreen from './features/auth/components/LoginScreen';
import RoomSelector from './features/rooms/components/RoomSelector';
import MachineList from './features/rooms/components/MachineList';
import ReadingForm from './features/readings/components/ReadingForm';
import UserManagement from './features/admin/components/userManagement';
import RoomManagement from './features/admin/components/RoomManagement';
import './index.css';

type ActiveTab = 'OPERATIONS' | 'USERS' | 'ROOMS';

const MainAppContent: React.FC = () => {
  const { isAuthenticated, loading, logout, user } = useAuth();
  
  // Estado para el menú Lateral Hamburguesa (Abierto/Cerrado)
  const [sidebarOpen, setSidebarOpen] = useState(true);
  
  // Estado de la pestaña activa
  const [activeTab, setActiveTab] = useState<ActiveTab>('OPERATIONS');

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

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    setSelectedMachineId(null);
    // En pantallas pequeñas se cierra el menú automáticamente al seleccionar una opción
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  return (
    <div className="app-layout">
      {/* Overlay para móviles cuando el sidebar está abierto */}
      {sidebarOpen && window.innerWidth < 768 && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      {/* MENÚ SIDEBAR DESPLEGABLE */}
      <aside className={`sidebar ${!sidebarOpen ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <span>🎰</span> Amusant System
          </div>
        </div>

        <nav className="sidebar-menu">
          <button 
            className={`sidebar-btn ${activeTab === 'OPERATIONS' ? 'active' : ''}`}
            onClick={() => handleTabChange('OPERATIONS')}
          >
            <span>🎰</span> Modo Operaciones
          </button>

          {isAdmin && (
            <>
              <div style={{ margin: '16px 0 8px 12px', fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>
                Administración
              </div>
              
              <button 
                className={`sidebar-btn ${activeTab === 'USERS' ? 'active' : ''}`}
                onClick={() => handleTabChange('USERS')}
              >
                <span>👥</span> Gestión de Usuarios
              </button>

              <button 
                className={`sidebar-btn ${activeTab === 'ROOMS' ? 'active' : ''}`}
                onClick={() => handleTabChange('ROOMS')}
              >
                <span>🏛️</span> Gestión de Salas
              </button>
            </>
          )}
        </nav>
      </aside>

      {/* ÁREA DE CONTENIDO PRINCIPAL */}
      <div className={`main-wrapper ${!sidebarOpen ? 'full-width' : ''}`}>
        {/* BARRA SUPERIOR (TOPBAR) */}
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button 
              className="hamburger-btn" 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              title="Alternar Menú"
            >
              ☰
            </button>
            <span style={{ fontSize: '14px', color: 'var(--text-muted)', fontWeight: 500 }}>
              {activeTab === 'OPERATIONS' && 'Flujo Operativo de Lecturas'}
              {activeTab === 'USERS' && 'Panel Global de Usuarios'}
              {activeTab === 'ROOMS' && 'Administración de Salas de Casino'}
            </span>
          </div>

          {/* PERFIL DE USUARIO Y SALIDA */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '14px', fontWeight: 600 }}>{user?.first_name || user?.username}</div>
              <span className={`role-badge ${user?.role?.toLowerCase()}`} style={{ fontSize: '10px' }}>
                {user?.role}
              </span>
            </div>

            <button 
              onClick={logout}
              style={{
                padding: '8px 14px',
                backgroundColor: 'rgba(244, 63, 94, 0.15)',
                border: '1px solid rgba(244, 63, 94, 0.3)',
                borderRadius: '8px',
                color: '#f43f5e',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '13px'
              }}
            >
              Cerrar Sesión
            </button>
          </div>
        </header>

        {/* CUERPO ADAPTABLE DE LA PÁGINA */}
        <main className="content-body">
          {activeTab === 'USERS' && isAdmin && <UserManagement />}
          {activeTab === 'ROOMS' && isAdmin && <RoomManagement />}
          {activeTab === 'OPERATIONS' && (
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
      </div>
    </div>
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
