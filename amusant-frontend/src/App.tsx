import React, { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginScreen from './features/auth/components/LoginScreen';
import RoomSelector from './features/rooms/components/RoomSelector';
import MachineList from './features/rooms/components/MachineList';
import ReadingForm from './features/readings/components/ReadingForm';
import './index.css';

const MainAppContent: React.FC = () => {
  const { isAuthenticated, loading, logout, user } = useAuth();
  
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [selectedMachineId, setSelectedMachineId] = useState<number | null>(null);

  if (loading) {
    return <div className="login-wrapper">Cargando módulos de seguridad...</div>;
  }

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  // MANEJO DE FLUJO OPERATIVO DE TRES NIVELES
  if (selectedRoomId && selectedMachineId) {
    // Pantalla 3: Formulario de Registro de la máquina elegida
    return (
      <main style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
        <ReadingForm 
          machineId={selectedMachineId}
          onBack={() => setSelectedMachineId(null)}
          onSuccess={() => {
            alert("✓ Lectura y evidencias guardadas con éxito en el servidor.");
            setSelectedMachineId(null); // Regresa al listado de máquinas para continuar el turno
          }}
        />
      </main>
    );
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
        <button onClick={logout} style={{ padding: '8px 16px', backgroundColor: '#ef5350', border: 'none', borderRadius: '4px', color: 'white', cursor: 'pointer' }}>
          Cerrar Sesión
        </button>
      </div>
      <hr style={{ borderColor: '#2e344a', margin: '2rem 0' }} />
      
      {!selectedRoomId ? (
        // Pantalla 1: Selección de Sala
        <RoomSelector onSelectRoom={(id) => setSelectedRoomId(id)} />
      ) : (
        // Pantalla 2: Listado de Máquinas de la sala elegida
        <MachineList 
          roomId={selectedRoomId} 
          onBack={() => setSelectedRoomId(null)} 
          onSelectMachine={(machineId) => setSelectedMachineId(machineId)}
        />
      )}
    </main>
  );
};

function App() {
  return (
    <AuthProvider>
      {/* Contenedor global de toasts con estilo dark mode */}
      <Toaster 
        position="top-right"
        toastOptions={{
          style: {
            background: '#1a1d29',
            color: '#f5f6fa',
            border: '1px solid #2e344a',
            borderRadius: '8px',
          },
        }}
      />
      <MainAppContent />
    </AuthProvider>
  );
}

export default App;
