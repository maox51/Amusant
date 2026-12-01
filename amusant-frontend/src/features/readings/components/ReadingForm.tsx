import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Icon from '../../../components/Icon';
import { meterFields, useCaptureReading } from '../hooks/useCaptureReading';
import './readingForm.css';

interface ReadingFormProps {
  machineId: number;
  onBack: () => void;
  onSuccess: () => void;
}

function PhotoPreview({ file, number, disabled, onRemove }: {
  file: File; number: number; disabled: boolean; onRemove: () => void;
}) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const preview = URL.createObjectURL(file);
    setUrl(preview);
    return () => URL.revokeObjectURL(preview);
  }, [file]);

  return <div className="reading-photo">
    <div className="image-preview-card">
      {url && <a href={url} target="_blank" rel="noreferrer" aria-label={'Ampliar foto ' + number}>
        <img src={url} alt={'Foto ' + number} />
      </a>}
      <button type="button" className="btn-remove-img" aria-label={'Quitar foto ' + number}
        onClick={onRemove} disabled={disabled}>×</button>
    </div>
    <small>Foto {number} · toca para ampliar</small>
  </div>;
}

const statusLabels = {
  missing: 'No se encontró la fila en las fotos.',
  unclear: 'La etiqueta o el valor no se pudo confirmar. Revisa la foto o toma otra.',
  conflict: 'Las fotos muestran valores distintos. Revisa cuál corresponde a esta lectura.',
};

export default function ReadingForm({ machineId, onBack, onSuccess }: ReadingFormProps) {
  const capture = useCaptureReading(machineId, () => {
    toast.success('Lectura y evidencias guardadas.');
    onSuccess();
  });

  return (
    <div className="capture-container">
      <button className="btn-back" onClick={onBack}><Icon name="back" /> Volver a máquinas</button>
      <h2>Registro de contadores <span className="count-tag">ID {machineId}</span></h2>
      <form onSubmit={capture.submit} className="reading-form">
        <section className="reading-evidence" aria-labelledby="evidence-heading">
          <div className="section-heading">
            <h3 id="evidence-heading">Evidencias fotográficas</h3>
            <p>Acerca la cámara a la pantalla de totales. Incluye las etiquetas y sus valores en la misma foto, sin reflejos.</p>
          </div>
          <div className="reading-photo-controls">
            <label className="file-upload-zone" htmlFor="meter-camera">
              <Icon name="camera" /><strong>Tomar foto</strong>
              <input id="meter-camera" type="file" accept="image/*"
                capture="environment" onChange={capture.addImages} className="visually-hidden" disabled={capture.busy} />
            </label>
            <label className="file-upload-zone" htmlFor="meter-gallery">
              <Icon name="file" /><strong>Adjuntar fotos</strong>
              <input id="meter-gallery" type="file" accept="image/jpeg,image/png,image/webp"
                multiple onChange={capture.addImages} className="visually-hidden" disabled={capture.busy} />
            </label>
          </div>
          <small>{capture.images.length} de 4 fotos · JPEG, PNG o WebP</small>
          {capture.images.length > 0 && <div className="preview-gallery">
            {capture.images.map((file, index) => <PhotoPreview key={index} file={file} number={index + 1}
              disabled={capture.busy} onRemove={() => capture.removeImage(index)} />)}
          </div>}
          <div className="reading-ai-actions">
            <button type="button" className="btn-login compact-button" onClick={capture.analyze}
              disabled={capture.busy || !capture.images.length}>
              {capture.analyzing ? 'Analizando fotos…' : capture.suggestions ? 'Volver a analizar con IA' : 'Extraer contadores con IA'}
            </button>
            <p aria-live="polite">{capture.analyzing ? 'Leyendo etiquetas y comparando valores…' :
              capture.suggestions ? 'Análisis listo. Revisa las sugerencias antes de usarlas.' :
                'Puedes usar la IA o ingresar los valores manualmente.'}</p>
          </div>
          {capture.analysisError && <div className="error-alert" role="alert">{capture.analysisError}</div>}
        </section>

        <section className="reading-meters" aria-labelledby="meter-heading">
          <div className="section-heading"><h3 id="meter-heading">Valores de contadores</h3>
            <p>Verifica los dígitos y decimales en la evidencia.</p></div>
          <div className="capture-grid">
            {meterFields.map(({ id, label }) => {
              const suggestion = capture.suggestions?.[id];
              const inputId = { coin_in: 'coinIn', coin_out: 'coinOut', jackpot: 'jackpot' }[id];
              return <div className="form-group" key={id}>
                <label htmlFor={inputId}>{label}</label>
                <input id={inputId} type="number" inputMode="decimal" min="0" max="99999999.99" step="0.01"
                  placeholder="Sin ingresar" value={capture.values[id]} disabled={capture.busy}
                  onChange={(event) => capture.editCounter(id, event.target.value)} required />
                {suggestion && <div className="meter-suggestion" data-status={suggestion.status}>
                  {suggestion.status === 'suggested' ? <strong>Sugerencia · {suggestion.value}</strong> :
                    <p>{statusLabels[suggestion.status]}</p>}
                  {suggestion.evidence.length > 0 && <ul>{suggestion.evidence.map((evidence) =>
                    <li key={evidence.photo}>Foto {evidence.photo} · {evidence.label} · {evidence.text}</li>,
                  )}</ul>}
                  {suggestion.value !== null && <button type="button" className="btn-back"
                    onClick={() => capture.useSuggestion(id)} disabled={capture.busy}
                    aria-label={'Usar sugerencia de ' + label}>Usar valor</button>}
                </div>}
              </div>;
            })}
          </div>
          {capture.images.length > 0 && <label className="reading-confirmation">
            <input type="checkbox" checked={capture.reviewed} required={capture.needsReview}
              disabled={capture.busy}
              onChange={(event) => capture.setReviewed(event.target.checked)} />
            <span>Confirmo que cotejé los tres contadores con las fotos.</span>
          </label>}
        </section>

        <label className="form-group">Observaciones técnicas (opcional)
          <textarea name="observaciones" disabled={capture.busy} />
        </label>
        {capture.error && <div className="error-alert" role="alert">{capture.error}</div>}
        <button type="submit" className="btn-login" disabled={capture.busy}>
          {capture.loading ? 'Guardando lectura…' : 'Finalizar y Guardar Lectura'}
        </button>
      </form>
    </div>
  );
}
