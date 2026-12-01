import { useState } from 'react';
import Icon from '../../components/Icon';

export interface MachineOption {
  id: number;
  numero_maquina: string;
  estado: 'ACTIVO' | 'INACTIVO' | 'MANTENIMIENTO';
  type_name: string;
  last_reading: string | null;
}
const states = { ACTIVO: 'Activa', INACTIVO: 'Inactiva', MANTENIMIENTO: 'En mantenimiento' };

export default function RoomMachines({ machines, selected, onSelect, roomName, timezone }: {
  machines: MachineOption[]; selected: string; onSelect: (id: string) => void; roomName: string; timezone: string;
}) {
  const [search, setSearch] = useState('');
  const dateTime = new Intl.DateTimeFormat('es-NI', {
    dateStyle: 'short', timeStyle: 'short', timeZone: timezone,
  });
  const match = search.trim().toLocaleLowerCase('es-NI');
  const visible = machines.filter((machine) => (machine.numero_maquina + ' ' + machine.type_name)
    .toLocaleLowerCase('es-NI').includes(match));

  return <article className="dashboard-panel room-machines" aria-labelledby="room-machines-title">
    <header className="counter-history-header">
      <div><h2 id="room-machines-title">Máquinas de {roomName}</h2>
        <p>{machines.length} registradas · Selecciona una máquina para consultar sus contadores.</p></div>
      {!!machines.length && <label className="form-group">
        <span className="visually-hidden">Buscar máquinas de la sala</span>
        <input type="search" placeholder="Buscar por código o tipo" value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>}
    </header>
    {!!machines.length && <button className="btn-back all-room-machines" aria-pressed={!selected}
      onClick={() => onSelect('')}>Todas las máquinas de la sala</button>}
    {!visible.length && <p className="counter-status" role="status">
      {machines.length ? 'No hay máquinas que coincidan con la búsqueda.' : 'Esta sala todavía no tiene máquinas registradas.'}
    </p>}
    {!!visible.length && <ul className="room-machine-list">
      {visible.map((machine) => <li key={machine.id}>
        <button type="button" className="room-machine-option" aria-pressed={selected === String(machine.id)}
          onClick={() => onSelect(String(machine.id))}>
          <span className="room-machine-icon"><Icon name="machine" /></span>
          <span className="room-machine-details">
            <strong>{machine.numero_maquina}</strong>
            <span>{machine.type_name} · {states[machine.estado]}</span>
            <small>{machine.last_reading ? 'Última del período · ' + dateTime.format(new Date(machine.last_reading)) : 'Sin lecturas en el período'}</small>
          </span>
          <Icon name="arrow" className="room-machine-arrow" />
        </button>
      </li>)}
    </ul>}
  </article>;
}
