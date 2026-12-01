import React, { lazy, Suspense, useState } from 'react';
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

const OperationsDashboard = lazy(() => import('./features/dashboard/OperationsDashboard'));
const RecordsView = lazy(() => import('./features/records/RecordsView'));
const ReadingDetail = lazy(() => import('./features/records/ReadingDetail'));
const MachineCatalog = lazy(() => import('./features/admin/components/MachineCatalog'));

type ActiveTab = 'DASHBOARD' | 'RECORDS' | 'OPERATIONS' | 'USERS' | 'ROOMS' | 'CATALOG';

const MainAppContent: React.FC = () => {
  const { isAuthenticated, loading, user } = useAuth();
  if (loading) return <div className="login-wrapper" role="status">Cargando sesión…</div>;
  return isAuthenticated ? <Workspace key={user?.id} /> : <LoginScreen />;
};

const Workspace: React.FC = () => {
  const { logout, user } = useAuth();
  
  // Estado para el menú Lateral Hamburguesa (Abierto/Cerrado)
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 768);
  
  // Estado de la pestaña activa
  const [activeTab, setActiveTab] = useState<ActiveTab>('DASHBOARD');
  const [recordId, setRecordId] = useState<number | null>(null);

  // Estados del flujo operativo
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [selectedMachineId, setSelectedMachineId] = useState<number | null>(null);

  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    setRecordId(null);
    setSelectedMachineId(null);
    // En pantallas pequeñas se cierra el menú automáticamente al seleccionar una opción
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  return (
    <div className="app-layout">
      {/* Overlay para móviles cuando el sidebar está abierto */}
      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      {/* MENÚ SIDEBAR DESPLEGABLE */}
      <aside inert={!sidebarOpen} className={`sidebar ${!sidebarOpen ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <span className="brand-mark"><Icon name="logo" /></span><span>Amusant<small>CONTROL DE CONTADORES</small></span>
          </div>
        </div>

        <nav className="sidebar-menu" aria-label="Menú principal">
          <div className="nav-label">Espacio de trabajo</div>
          <button className={`sidebar-btn ${activeTab === 'DASHBOARD' ? 'active' : ''}`}
            aria-current={activeTab === 'DASHBOARD' ? 'page' : undefined} onClick={() => handleTabChange('DASHBOARD')}>
            <Icon name="chart" /> Panorama operativo
          </button>
          <button 
            className={`sidebar-btn ${activeTab === 'OPERATIONS' ? 'active' : ''}`}
            aria-current={activeTab === 'OPERATIONS' ? 'page' : undefined}
              onClick={() => handleTabChange('OPERATIONS')}
          >
            <Icon name="scan" /> Lecturas de contadores
          </button>

          <button className={`sidebar-btn ${activeTab === 'RECORDS' ? 'active' : ''}`}
            aria-current={activeTab === 'RECORDS' ? 'page' : undefined} onClick={() => handleTabChange('RECORDS')}>
            <Icon name="file" /> Registros de auditoría
          </button>

          {isAdmin && (
            <>
              <div className="nav-label">
                Administración
              </div>
              
              <button 
                className={`sidebar-btn ${activeTab === 'USERS' ? 'active' : ''}`}
                aria-current={activeTab === 'USERS' ? 'page' : undefined}
              onClick={() => handleTabChange('USERS')}
              >
                <Icon name="users" /> Gestión de usuarios
              </button>

              <button 
                className={`sidebar-btn ${activeTab === 'ROOMS' ? 'active' : ''}`}
                aria-current={activeTab === 'ROOMS' ? 'page' : undefined}
              onClick={() => handleTabChange('ROOMS')}
              >
                <Icon name="building" /> Gestión de salas
              </button>
              <button className={`sidebar-btn ${activeTab === 'CATALOG' ? 'active' : ''}`}
                aria-current={activeTab === 'CATALOG' ? 'page' : undefined} onClick={() => handleTabChange('CATALOG')}>
                <Icon name="machine" /> Catálogo de máquinas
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
              {activeTab === 'DASHBOARD' && 'Operaciones / Panorama'}
              {activeTab === 'RECORDS' && 'Operaciones / Registros'}
              {activeTab === 'CATALOG' && 'Administración / Catálogo'}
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
          <Suspense fallback={<p role="status">Cargando módulo…</p>}>
            {activeTab === 'DASHBOARD' && <OperationsDashboard onCapture={() => handleTabChange('OPERATIONS')} onOpenReading={setRecordId} />}
            {activeTab === 'RECORDS' && <RecordsView onOpenReading={setRecordId} />}
            {activeTab === 'CATALOG' && isAdmin && <MachineCatalog />}
          </Suspense>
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
      {recordId !== null && <Suspense fallback={<p className="visually-hidden" role="status">Abriendo registro…</p>}>
        <ReadingDetail key={recordId} id={recordId} onClose={() => setRecordId(null)} />
      </Suspense>}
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
