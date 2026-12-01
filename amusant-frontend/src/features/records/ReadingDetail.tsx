import { useEffect, useId, useRef, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { apiError } from '../../api/apiError';
import Icon from '../../components/Icon';
import './records.css';

interface Reading {
  id: number;
  maquina_codigo: string;
  sala_nombre: string;
  encargado_username: string;
  fecha_hora: string;
  coin_in: string;
  coin_out: string;
  jackpot: string;
  verificacion_humana: boolean;
  fotos: { id: number }[];
}

const currency = new Intl.NumberFormat('es-NI', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateTime = new Intl.DateTimeFormat('es-NI', {
  dateStyle: 'long', timeStyle: 'medium', timeZone: 'America/Managua',
});
const meterLabels = { coin_in: 'Coin In', coin_out: 'Coin Out', jackpot: 'Jackpot' } as const;

function EvidenceViewer({ reading }: { reading: Reading }) {
  const [selected, setSelected] = useState(0);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [zoom, setZoom] = useState(false);
  const [revision, setRevision] = useState(0);
  const photo = reading.fotos[selected];
  const viewer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!photo) return;
    const controller = new AbortController();
    let url = '';
    axiosClient.get<Blob>('audits/lecturas/' + reading.id + '/fotos/' + photo.id + '/', {
      responseType: 'blob', signal: controller.signal,
    }).then(({ data }) => {
      if (controller.signal.aborted) return;
      url = URL.createObjectURL(data);
      setPreview(url);
    }).catch(() => {
      if (!controller.signal.aborted) setError('La imagen de esta evidencia no está disponible.');
    });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [reading.id, photo, revision]);

  function selectPhoto(index: number) {
    if (index === selected) return;
    setError('');
    setZoom(false);
    setPreview('');
    setSelected(index);
    viewer.current?.scrollTo(0, 0);
  }

  return <section className="record-evidence" aria-labelledby="record-evidence-title">
    <div className="record-evidence-header">
      <div>
        <h3 id="record-evidence-title">Evidencia fotográfica</h3>
        {photo && <p>Foto {selected + 1} de {reading.fotos.length}</p>}
      </div>
      {!!preview && !error && <button type="button" className="btn-back" aria-pressed={zoom}
        onClick={() => { setZoom(!zoom); if (zoom) viewer.current?.scrollTo(0, 0); }}>
        {zoom ? 'Ajustar imagen' : 'Ampliar imagen'}
      </button>}
    </div>
    <div ref={viewer} className={'record-photo-frame' + (zoom ? ' zoomed' : '')} tabIndex={zoom ? 0 : undefined}
      role="region" aria-label="Visor de evidencia">
      {error ? <div className="record-photo-message" role="alert">{error}
        <button type="button" className="btn-back" onClick={() => {
          setError(''); setPreview(''); setZoom(false); setRevision((value) => value + 1);
        }}>Reintentar</button></div>
        : preview ? <img src={preview} alt={'Evidencia ' + (selected + 1) + ' de la máquina ' + reading.maquina_codigo}
          onError={() => setError('La imagen de esta evidencia no se pudo mostrar.')} />
        : <div className="record-photo-message" role="status">
          <Icon name="camera" /> {photo ? 'Cargando evidencia…' : 'Este registro no tiene fotos adjuntas.'}
        </div>}
    </div>
    {reading.fotos.length > 1 && <nav className="record-photo-nav" aria-label="Seleccionar evidencia">
      <button type="button" className="btn-back" disabled={selected === 0} onClick={() => selectPhoto(selected - 1)}>Anterior</button>
      <button type="button" className="btn-back" disabled={selected === reading.fotos.length - 1}
        onClick={() => selectPhoto(selected + 1)}>Siguiente</button>
    </nav>}
  </section>;
}

export default function ReadingDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [reading, setReading] = useState<Reading | null>(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    element?.showModal();
    return () => {
      element?.close();
      queueMicrotask(() => {
        if (!element?.isConnected && opener instanceof HTMLElement && opener.isConnected) {
          opener.focus({ preventScroll: true });
        }
      });
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    axiosClient.get<Reading>('audits/lecturas/' + id + '/', { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setReading(data); })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) setError(apiError(failure, 'No se pudo abrir el registro.'));
      });
    return () => controller.abort();
  }, [id, revision]);

  return <dialog ref={dialog} className="record-dialog" aria-labelledby={titleId}
    onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <header className="record-dialog-header">
      <div>
        <p>Registro #{id}</p>
        <h2 id={titleId}>{reading ? 'Máquina ' + reading.maquina_codigo : 'Detalle de lectura'}</h2>
        {reading && <span>{reading.sala_nombre}</span>}
      </div>
      <button type="button" className="btn-back" onClick={onClose} aria-label="Cerrar detalle">×</button>
    </header>
    {error ? <div className="error-alert record-detail-error" role="alert">{error}{' '}
      <button type="button" className="btn-back" onClick={() => { setError(''); setRevision((value) => value + 1); }}>Reintentar</button>
    </div> : !reading ? <p className="record-detail-error" role="status">Cargando registro…</p> :
      <div className="record-detail-grid">
        <EvidenceViewer reading={reading} />
        <section className="record-metadata">
          <h3>Contadores guardados</h3>
          <dl className="record-meter-values">
            {Object.entries(meterLabels).map(([field, label]) => <div key={field}>
              <dt>{label}</dt><dd>{currency.format(Number(reading[field as keyof typeof meterLabels]))}</dd>
            </div>)}
          </dl>
          <dl className="record-audit-meta">
            <div><dt>Fecha de captura</dt><dd><time dateTime={reading.fecha_hora}>{dateTime.format(new Date(reading.fecha_hora))}</time><small>Hora de Nicaragua · UTC−6</small></dd></div>
            <div><dt>Usuario</dt><dd>{reading.encargado_username}</dd></div>
            <div><dt>Verificación</dt><dd><span className={'role-badge ' + (reading.verificacion_humana ? 'auditor' : 'encargado')}>
              {reading.verificacion_humana ? 'Verificada' : 'Pendiente'}
            </span></dd></div>
          </dl>
        </section>
      </div>}
  </dialog>;
}
