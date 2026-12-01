import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { apiError } from '../../api/apiError';
import type { Sala, Tragamonedas } from '../../types';
import CounterHistory from '../dashboard/CounterHistory';
import './records.css';

export default function RecordsView({ onOpenReading }: { onOpenReading: (id: number) => void }) {
  const [rooms, setRooms] = useState<Sala[]>([]);
  const [machines, setMachines] = useState<Tragamonedas[]>([]);
  const [room, setRoom] = useState('');
  const [machine, setMachine] = useState('');
  const [allDates, setAllDates] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    const request = room
      ? axiosClient.get<Tragamonedas[]>('rooms/maquinas/', { params: { sala: room }, signal }).then(({ data }) => {
        if (!signal.aborted) setMachines(data);
      })
      : axiosClient.get<Sala[]>('rooms/salas/', { signal }).then(({ data }) => {
        if (!signal.aborted) setRooms(data);
      });
    request.catch((failure: unknown) => {
      if (!signal.aborted) setError(apiError(failure, 'No se pudieron cargar los filtros.'));
    });
    return () => controller.abort();
  }, [room, revision]);

  const roomName = rooms.find((item) => String(item.id) === room)?.nombre;
  const machineName = machines.find((item) => String(item.id) === machine)?.numero_maquina;
  const label = [roomName, machineName].filter(Boolean).join(' / ') || 'Todas las salas disponibles';

  return (
    <section className="records-workspace" aria-labelledby="records-title">
      <header className="dashboard-header">
        <div>
          <h1 id="records-title">Registros de auditoría</h1>
          <p>Consulta una lectura para cotejar los contadores guardados con sus fotografías.</p>
        </div>
      </header>
      <div className="records-filters">
        <label className="form-group">Sala
          <select aria-label="Sala" value={room} onChange={(event) => {
            setRoom(event.target.value);
            setMachines([]);
            setMachine('');
            setError('');
          }}>
            <option value="">Todas las salas</option>
            {rooms.map((item) => <option value={item.id} key={item.id}>{item.nombre}</option>)}
          </select>
        </label>
        {room && <label className="form-group">Máquina
          <select aria-label="Máquina" value={machine} onChange={(event) => setMachine(event.target.value)} disabled={!machines.length}>
            <option value="">Todas las máquinas</option>
            {machines.map((item) => <option value={item.id} key={item.id}>{item.numero_maquina}</option>)}
          </select>
        </label>}
      </div>
      {error && <div className="error-alert" role="alert">{error}{' '}
        <button className="btn-back" onClick={() => { setError(''); setRevision((value) => value + 1); }}>Reintentar</button>
      </div>}
      <CounterHistory key={room + ':' + machine} days={30} room={room} machine={machine}
        scopeLabel={label} allDates={allDates} setAllDates={setAllDates} onOpenReading={onOpenReading} />
    </section>
  );
}
