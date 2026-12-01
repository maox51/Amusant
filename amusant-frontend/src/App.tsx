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
import Icon from './components/Icon';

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
            <span className="brand-mark"><Icon name="logo" /></span><span>Amusant<small>CONTROL DE CONTADORES</small></span>
          </div>
        </div>

        <nav className="sidebar-menu" aria-label="Menú principal">
          <div className="nav-label">Espacio de trabajo</div>
          <button 
            className={`sidebar-btn ${activeTab === 'OPERATIONS' ? 'active' : ''}`}
            onClick={() => handleTabChange('OPERATIONS')}
          >
            <Icon name="scan" /> Lecturas de contadores
          </button>

          {isAdmin && (
            <>
              <div className="nav-label">
                Administración
              </div>
              
              <button 
                className={`sidebar-btn ${activeTab === 'USERS' ? 'active' : ''}`}
                onClick={() => handleTabChange('USERS')}
              >
                <Icon name="users" /> Gestión de usuarios
              </button>

              <button 
                className={`sidebar-btn ${activeTab === 'ROOMS' ? 'active' : ''}`}
                onClick={() => handleTabChange('ROOMS')}
              >
                <Icon name="building" /> Gestión de salas
              </button>
            </>
          )}
        </nav>
        <div className="sidebar-footer"><Icon name="scan" /> <span>Amusant Operations<small>Plataforma de control operativo</small></span></div>
      </aside>

      {/* ÁREA DE CONTENIDO PRINCIPAL */}
      <div className={`main-wrapper ${!sidebarOpen ? 'full-width' : ''}`}>
        {/* BARRA SUPERIOR (TOPBAR) */}
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button 
              className="hamburger-btn" 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              title="Alternar menú" aria-expanded={sidebarOpen} aria-label="Alternar menú"
            >
              <Icon name="menu" />
            </button>
            <span style={{ fontSize: '14px', color: 'var(--text-muted)', fontWeight: 500 }}>
              {activeTab === 'OPERATIONS' && 'Operaciones / Lecturas'}
              {activeTab === 'USERS' && 'Administración / Usuarios'}
              {activeTab === 'ROOMS' && 'Administración / Salas'}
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
              className="logout-btn"
              aria-label="Cerrar sesión"
            >
              <Icon name="logout" /> <span>Salir</span>
            </button>
          </div>
        </header>

        {/* CUERPO ADAPTABLE DE LA PÁGINA */}
        <main className="content-body">
          {activeTab === 'OPERATIONS' && <div className="workflow-steps" aria-label="Flujo de lectura">{['Seleccionar sala', 'Seleccionar máquina', 'Registrar lectura'].map((label, index) => <span key={label} className={index === (selectedMachineId ? 2 : selectedRoomId ? 1 : 0) ? 'current' : index < (selectedMachineId ? 2 : selectedRoomId ? 1 : 0) ? 'complete' : ''}><b>{index + 1}</b>{label}</span>)}</div>}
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
            background: '#ffffff',
            color: '#202d3d',
            border: '1px solid #dce4eb',
            borderRadius: '8px',
          },
        }}
      />
      <MainAppContent />
    </AuthProvider>
  );
}

export default App;
