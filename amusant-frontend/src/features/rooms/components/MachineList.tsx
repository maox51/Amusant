import Icon from '../../../components/Icon';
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
        <Icon name="back" /> Volver a salas
      </button>
      
      <div className="eyebrow">OPERACIONES</div><h2>Inventario de máquinas <span className="count-tag">{machines.length}</span></h2>
      <p style={{ color: '#8a8f9e' }}>Seleccione una máquina para registrar sus contadores.</p>

      <div className="machines-grid">
        {machines.map((machine) => (
          <button type="button"
            key={machine.id} 
            className="machine-card"
            onClick={() => machine.estado.toUpperCase() === 'ACTIVO' && onSelectMachine(machine.id)}
            disabled={machine.estado.toUpperCase() !== 'ACTIVO'}
          >
            {/* Ícono representativo de Tragamonedas */}
            <div className="machine-icon-wrapper">
              <Icon name="machine" />
            </div>
            
            {/* machine numbrer */}
            <h3>Máquina #{machine.numero_maquina}</h3>
            
            <div className="machine-type-badge">
              {machine.tipo_maquina_detalle?.nombre || 'Slot Estándar'}
            </div>

            <div className="status-indicator">
              <span className={`dot ${machine.estado.toLowerCase()}`}></span>
              {machine.estado}
            </div>
          </button>
        ))}
      </div>

      {machines.length === 0 && (
        <div className="empty-state"><Icon name="machine" /><h3>No hay máquinas registradas</h3><p>El inventario de esta sala aparecerá aquí.</p></div>
      )}
    </div>
  );
};

export default MachineList;