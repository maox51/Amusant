import { useEffect, useRef, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { apiError } from '../../api/apiError';
import Icon from '../../components/Icon';
import './dashboard.css';

interface CounterReading {
  id: number;
  date: string;
  room: string;
  machine: string;
  auditor: string;
  coin_in: string;
  coin_out: string;
  jackpot: string;
  verified: boolean;
}
interface HistoryPage {
  timezone: string;
  count: number;
  previous: string | null;
  next: string | null;
  results: CounterReading[];
}

interface Props {
  days: number;
  room: string;
  machine: string;
  scopeLabel: string;
  allDates: boolean;
  setAllDates: (enabled: boolean) => void;
  onOpenReading: (id: number) => void;
}

const endpoint = 'audits/dashboard/contadores/';
const integer = new Intl.NumberFormat('es-NI');
const amount = new Intl.NumberFormat('es-NI', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function CounterHistory({ days, room, machine, scopeLabel, allDates, setAllDates, onOpenReading }: Props) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<HistoryPage | null>(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [exportError, setExportError] = useState('');
  const [exporting, setExporting] = useState(false);
  const download = useRef<AbortController | null>(null);

  const period = allDates ? 'all' : days;
  const dateTime = new Intl.DateTimeFormat('es-NI', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: data?.timezone,
  });

  useEffect(() => {
    const controller = new AbortController();
    axiosClient.get<HistoryPage>(endpoint, {
      params: { days: period, room: room || undefined, machine: machine || undefined, page },
      signal: controller.signal,
    }).then((response) => {
      if (!controller.signal.aborted) setData(response.data);
    }).catch((failure: unknown) => {
      if (!controller.signal.aborted) setError(apiError(failure, 'No se pudo cargar el historial.'));
    });
    return () => controller.abort();
  }, [period, room, machine, page, revision]);

  useEffect(() => () => download.current?.abort(), []);

  const goToPage = (next: number) => {
    setData(null);
    setError('');
    setPage(next);
  };

  async function exportExcel() {
    if (download.current) return;
    const controller = new AbortController();
    download.current = controller;
    setExporting(true);
    setExportError('');
    try {
      const response = await axiosClient.get<Blob>(endpoint + 'excel/', {
        params: { days: period, room: room || undefined, machine: machine || undefined },
        responseType: 'blob', signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      const filename = /filename="(contadores_[\w-]+\.xlsx)"/.exec(response.headers['content-disposition'] ?? '')?.[1];
      const url = URL.createObjectURL(response.data);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename ?? 'contadores.xlsx';
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      if (!controller.signal.aborted) setExportError('No se pudo descargar el archivo de Excel. Intenta de nuevo.');
    } finally {
      download.current = null;
      if (!controller.signal.aborted) setExporting(false);
    }
  }

  return (
    <article className="dashboard-panel counter-history" aria-labelledby="counter-history-title">
      <header className="counter-history-header">
        <div>
          <h2 id="counter-history-title">Historial de contadores</h2>
          <p>{scopeLabel} · {allDates ? 'Todo el historial' : 'Últimos ' + days + ' días'}{data && ' · ' + data.timezone}</p>
        </div>
        <button className="btn-login compact-button capture-link" disabled={exporting || !data?.count} onClick={exportExcel}>
          <Icon name="file" /> {exporting ? 'Preparando Excel…' : 'Exportar a Excel'}
        </button>
      </header>
      <label className="counter-all-dates">
        <input type="checkbox" checked={allDates} disabled={exporting} onChange={(event) => {
          setData(null);
          setError('');
          setExportError('');
          setPage(1);
          setAllDates(event.target.checked);
        }} />
        Incluir todo el historial
      </label>
      {exportError && <div className="error-alert" role="alert">{exportError}</div>}
      {error ? <div className="error-alert" role="alert">{error}{' '}
        <button className="btn-back" onClick={() => {
          if (page > 1) goToPage(1);
          else { setError(''); setRevision((value) => value + 1); }
        }}>Reintentar</button>
      </div> : !data ? <p className="counter-status" role="status">Cargando contadores…</p> : <>
        {!!data.count && <p className="counter-scroll-hint">Desliza la tabla para ver las demás columnas.</p>}
        <div className="admin-table-wrapper counter-table" role="region" aria-label="Tabla de lecturas de contadores" tabIndex={0}>
          <table className="admin-table">
            <thead><tr><th scope="col">Fecha</th><th scope="col">Sala</th><th scope="col">Máquina</th>
              <th scope="col">Coin In</th><th scope="col">Coin Out</th><th scope="col">Jackpot</th>
              <th scope="col">Usuario</th><th scope="col">Verificación</th></tr></thead>
            <tbody>
              {!data.count && <tr><td className="table-empty" colSpan={8}>No hay lecturas para los filtros seleccionados.</td></tr>}
              {data.results.map((reading) => <tr key={reading.id}>
                <td><time dateTime={reading.date}>{dateTime.format(new Date(reading.date))}</time></td>
                <td>{reading.room}</td><td><strong>{reading.machine}</strong>
                  <button type="button" className="record-detail-link" onClick={() => onOpenReading(reading.id)}
                    aria-label={'Ver registro ' + reading.id + ' de la máquina ' + reading.machine}>Ver detalle</button>
                </td>
                <td className="counter-value">{amount.format(Number(reading.coin_in))}</td>
                <td className="counter-value">{amount.format(Number(reading.coin_out))}</td>
                <td className="counter-value">{amount.format(Number(reading.jackpot))}</td>
                <td>{reading.auditor}</td>
                <td><span className={'role-badge ' + (reading.verified ? 'auditor' : 'encargado')}>{reading.verified ? 'Verificada' : 'Pendiente'}</span></td>
              </tr>)}
            </tbody>
          </table>
        </div>
        {data.count > 0 && <div className="counter-pagination">
          <span role="status">Página {integer.format(page)} · {integer.format(data.count)} lecturas</span>
          {(data.previous || data.next) && <nav aria-label="Páginas del historial">
            <button className="btn-back" disabled={!data.previous} onClick={() => goToPage(page - 1)}>Anterior</button>
            <button className="btn-back" disabled={!data.next} onClick={() => goToPage(page + 1)}>Siguiente</button>
          </nav>}
        </div>}
      </>}
    </article>
  );
}
