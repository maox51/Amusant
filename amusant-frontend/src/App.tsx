import { useState } from 'react';
import RoomSelector from './features/rooms/components/RoomSelector';
import './App.css'; // Mantiene los estilos base por ahora

function App() {
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);

  const handleRoomSelect = (roomId: number) => {
    console.log(`Sala seleccionada en el componente App: ${roomId}`);
    setSelectedRoomId(roomId);
    // Aquí es donde el flujo avanzará: cuando se seleccione la sala,
    // React ocultará este selector y mostrará las máquinas de esa sala.
  };

  return (
    <main style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>Sistema de Gestión Amusant</h1>
      <hr />
      
      {/* Renderizamos nuestro componente modular */}
      <RoomSelector onSelectRoom={handleRoomSelect} />
      
      {selectedRoomId && (
        <div style={{ marginTop: '1.5rem', color: '#4caf50' }}>
          <strong>✓ Estado de flujo:</strong> Sala ID {selectedRoomId} guardada en el estado de React.
        </div>
      )}
    </main>
  );
}

export default App;
