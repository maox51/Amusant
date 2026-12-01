import { lazy, Suspense, useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import axiosClient from '../../api/axiosClient';
import { apiError } from '../../api/apiError';
import { dayLabel, type DailyReading } from './dailyReading';
import ChartErrorBoundary from './ChartErrorBoundary';
import './dashboard.css';

interface RoomOption { id: number; nombre: string }
interface Coverage { id: number; name: string; active: number; maintenance: number; covered: number }
interface Reading {
  id: number;
  fecha_hora: string;
  maquina__numero_maquina: string;
  maquina__sala__nombre: string;
  verificacion_humana: boolean;
}
interface DashboardData {
  scope: 'network' | 'personal';
  timezone: string;
  rooms: RoomOption[];
  totals: { readings: number; verified: number };
  daily: DailyReading[];
  coverage: Coverage[];
  recent: Reading[];
}

const ActivityChart = lazy(() => import('./ActivityChart'));
const periods = [7, 30, 90] as const;
const number = new Intl.NumberFormat('es-NI');

export default function OperationsDashboard({ onCapture }: { onCapture: () => void }) {
  const [days, setDays] = useState<number>(30);
  const [room, setRoom] = useState('');
  const [data, setData] = useState<DashboardData | null>(null);
  const [rooms, setRooms] = useState<RoomOption[]>([]);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    axiosClient.get<DashboardData>('audits/dashboard/', {
      params: { days, room: room || undefined }, signal: controller.signal,
    }).then((response) => {
      if (controller.signal.aborted) return;
      setData(response.data);
      setRooms(response.data.rooms);
    }).catch((failure: unknown) => {
      if (!controller.signal.aborted) setError(apiError(failure, 'No se pudo cargar el panorama operativo.'));
    });
    return () => controller.abort();
  }, [days, room, revision]);

  const selectRoom = (value: string) => {
    if (value === room) return;
    setData(null);
    setError('');
    setRoom(value);
  };

  const active = data?.coverage.reduce((sum, row) => sum + row.active, 0) ?? 0;
  const covered = data?.coverage.reduce((sum, row) => sum + row.covered, 0) ?? 0;
  const maintenance = data?.coverage.reduce((sum, row) => sum + row.maintenance, 0) ?? 0;
  const percent = active ? Math.round(100 * covered / active) : null;
  const dateTime = data && new Intl.DateTimeFormat('es-NI', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: data.timezone,
  });

  return (
    <section className="operations-dashboard" aria-labelledby="dashboard-title">
      <header className="dashboard-header">
        <div>
          <h1 id="dashboard-title">Panorama operativo</h1>
          <p>{data?.scope === 'personal' ? 'Tus lecturas y máquinas activas en las salas asignadas.' : 'Cobertura de máquinas y seguimiento de lecturas por sala.'}</p>
        </div>
        <button className="btn-login compact-button capture-link" onClick={onCapture}><Icon name="scan" /> Registrar lectura</button>
      </header>

      <div className="dashboard-filters">
        <div className="segmented" aria-label="Período">
          {periods.map((period) => <button key={period} aria-pressed={days === period} onClick={() => {
            if (days === period) return;
            setError('');
            setData(null);
            setDays(period);
          }}>{period} días</button>)}
        </div>
        <label className="form-group dashboard-room"><span>Sala</span>
          <select aria-label="Sala" value={room} onChange={(event) => selectRoom(event.target.value)}>
            <option value="">Todas las salas disponibles</option>
            {rooms.map((option) => <option value={option.id} key={option.id}>{option.nombre}</option>)}
          </select>
        </label>
      </div>

      {error ? <div className="error-alert" role="alert">{error} <button className="btn-back" onClick={() => { setError(''); setRevision((value) => value + 1); }}>Reintentar</button></div>
        : !data ? <div className="dashboard-loading" role="status">Cargando datos operativos…</div> : <>
        {!data.rooms.length && <div className="dashboard-loading">{data.scope === 'personal' ? 'Todavía no tienes salas asignadas.' : 'Todavía no hay salas registradas.'}</div>}
        <div className="dashboard-overview">
          <article className="coverage-hero">
            <div>
              <p className="metric-label">Cobertura de máquinas activas</p>
              <strong>{percent === null ? '—' : percent + '%'}</strong>
              <p>{number.format(covered)} de {number.format(active)} máquinas activas con al menos una lectura.</p>
            </div>
            <div className="coverage-ring" aria-hidden="true" style={{ background: 'conic-gradient(#77e5ce ' + (percent ?? 0) + '%, #395765 0)' }}><Icon name="scan" /></div>
          </article>
          <article className="dashboard-metric"><p className="metric-label">Lecturas registradas</p><strong>{number.format(data.totals.readings)}</strong><small>{number.format(data.totals.verified)} con verificación humana</small></article>
          <article className="dashboard-metric"><p className="metric-label">Activas sin lectura</p><strong>{number.format(active - covered)}</strong><small>{number.format(maintenance)} máquinas en mantenimiento</small></article>
        </div>

        <div className="dashboard-grid">
          <article className="dashboard-panel activity-panel">
            <h2>Ritmo de captura</h2>
            <p>{dayLabel(data.daily[0].date)} – {dayLabel(data.daily[data.daily.length - 1].date)} · {data.timezone}</p>
            {data.totals.readings ? (
              <ChartErrorBoundary>
                <Suspense fallback={<div className="chart-empty" role="status">Cargando gráfico…</div>}>
                  <ActivityChart daily={data.daily} />
                </Suspense>
              </ChartErrorBoundary>
            ) : <div className="chart-empty">Sin lecturas en este período.</div>}
            <details className="chart-data">
              <summary>Ver datos por día</summary>
              <div className="admin-table-wrapper"><table className="admin-table"><thead><tr><th>Fecha</th><th>Lecturas</th></tr></thead>
                <tbody>{data.daily.map((day) => <tr key={day.date}><td>{dayLabel(day.date)}</td><td>{day.readings}</td></tr>)}</tbody>
              </table></div>
            </details>
          </article>
          <article className="dashboard-panel">
            <h2>Cobertura por sala</h2>
            <p>Ordenada por máquinas activas pendientes de lectura.</p>
            <div className="room-coverage">
              {!data.coverage.length && <p>No hay salas para mostrar.</p>}
              {data.coverage.map((item) => <div className="coverage-row" key={item.id}>
                <div><button className="coverage-room" onClick={() => selectRoom(room === String(item.id) ? '' : String(item.id))}
                  aria-pressed={room === String(item.id)}>{item.name}</button>
                  <span>{item.active ? (item.active - item.covered) + ' pendientes' : 'Sin máquinas activas'}</span></div>
                <progress max={item.active || 1} value={item.covered} aria-label={'Cobertura de ' + item.name} />
                <small>{item.covered} de {item.active} activas con lectura</small>
              </div>)}
            </div>
          </article>
        </div>

        <article className="dashboard-panel recent-panel">
          <h2>Últimas lecturas</h2>
          <div className="admin-table-wrapper"><table className="admin-table">
            <thead><tr><th>Fecha</th><th>Sala</th><th>Máquina</th><th>Verificación</th></tr></thead>
            <tbody>
              {!data.recent.length && <tr><td className="table-empty" colSpan={4}>No hay lecturas para los filtros seleccionados.</td></tr>}
              {data.recent.map((reading) => <tr key={reading.id}>
                <td><time dateTime={reading.fecha_hora}>{dateTime?.format(new Date(reading.fecha_hora))}</time></td>
                <td>{reading.maquina__sala__nombre}</td><td><strong>{reading.maquina__numero_maquina}</strong></td>
                <td><span className={'role-badge ' + (reading.verificacion_humana ? 'auditor' : 'encargado')}>{reading.verificacion_humana ? 'Verificada' : 'Pendiente'}</span></td>
              </tr>)}
            </tbody>
          </table></div>
        </article>
      </>}
    </section>
  );
}
