import React from 'react';
import { useMachines } from '../hooks/useMachines';

interface MachineListProps {
  roomId: number;
  onBack: () => void;
  onSelectMachine: (machineId: number) => void;
}

const MachineList: React.FC<MachineListProps> = ({ roomId, onBack, onSelectMachine }) => {
  const { machines, loading, error } = useMachines(roomId);

  if (loading) return <div style={{ padding: '2rem', color: '#8a8f9e' }}>Cargando inventario de tragamonedas...</div>;
  if (error) return <div className="login-error-alert">{error}</div>;

  return (
    <div className="machine-list-container">
      <button className="btn-back" onClick={onBack}>
        ← Volver a Selección de Salas
      </button>
      
      <h2>Inventario de Tragamonedas</h2>
      <p style={{ color: '#8a8f9e' }}>Seleccione la máquina para proceder con el Cierre de Turno / Lectura:</p>

      <div className="machines-grid">
        {machines.map((machine) => (
          <div 
            key={machine.id} 
            className="machine-card"
            onClick={() => machine.estado.toUpperCase() === 'ACTIVO' && onSelectMachine(machine.id)}
            style={{ opacity: machine.estado !== 'ACTIVA' ? 0.6 : 1 }}
          >
            {/* Ícono representativo de Tragamonedas */}
            <div className="machine-icon-wrapper">
              🎰
            </div>
            
            {/* machine numbrer */}
            <h3>MÁQUINA #{machine.numero_maquina}</h3>
            
            <div className="machine-type-badge">
              {machine.tipo_maquina_detalle?.nombre || 'Slot Estándar'}
            </div>

            <div className="status-indicator">
              <span className={`dot ${machine.estado.toLowerCase()}`}></span>
              {machine.estado}
            </div>
          </div>
        ))}
      </div>

      {machines.length === 0 && (
        <p style={{ color: '#8a8f9e', marginTop: '2rem' }}>No se encontraron máquinas registradas en esta sala.</p>
      )}
    </div>
  );
};

export default MachineList;