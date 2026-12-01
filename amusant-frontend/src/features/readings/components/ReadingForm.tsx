import Icon from '../../../components/Icon';
import React from 'react';
import toast from 'react-hot-toast'; // Importamos toast
import { useCaptureReading } from '../hooks/useCaptureReading';

interface ReadingFormProps {
  machineId: number;
  onBack: () => void;
  onSuccess: () => void;
}

const ReadingForm: React.FC<ReadingFormProps> = ({ machineId, onBack, onSuccess }) => {
  const {
    coinIn, setCoinIn,
    coinOut, setCoinOut,
    jackpot, setJackpot,
    observaciones, setObservaciones,
    images, handleImageChange, removeImage,
    loading, error, handleSubmitReading
  } = useCaptureReading(machineId, async () => {
    toast.success('✓ Lectura y evidencias guardadas con éxito', { duration: 4000 });
    onSuccess();
  });

  return (
    <div className="capture-container">
      <button className="btn-back" onClick={onBack} style={{ marginBottom: '16px' }}>
        <Icon name="back" /> Volver a máquinas
      </button>

      <div className="eyebrow">CAPTURA DE LECTURA</div><h2>Registro de contadores <span className="count-tag">ID {machineId}</span></h2>
      <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
        Ingrese con precisión los valores de los contadores e inserte las evidencias fotográficas.
      </p>

      <form onSubmit={handleSubmitReading}>
        {error && <div className="login-error-alert">{error}</div>}

        <div className="capture-grid">
          <div className="section-heading full-width"><h3>Valores de contadores</h3><p>Complete los tres campos requeridos.</p></div>
          <div className="form-group">
            <label htmlFor="coinIn">Coin In (Introducido)</label>
            <input
              id="coinIn"
              type="number"
              step="0.01"
              placeholder="0.00"
              value={coinIn}
              onChange={(e) => setCoinIn(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="coinOut">Coin Out (Pagado)</label>
            <input
              id="coinOut"
              type="number"
              step="0.01"
              placeholder="0.00"
              value={coinOut}
              onChange={(e) => setCoinOut(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="jackpot">Jackpot (Premio Mayor)</label>
            <input
              id="jackpot"
              type="number"
              step="0.01"
              placeholder="0.00"
              value={jackpot}
              onChange={(e) => setJackpot(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="form-group full-width">
            <label htmlFor="observaciones">Observaciones Técnicas (Opcional)</label>
            <textarea
              id="observaciones"
              className="form-control"
              placeholder="Ej: Cristal de contadores con rayones leves..."
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              disabled={loading}
            />
          </div>

          {/* Carga de Imágenes con Previsualización Real */}
          <div className="form-group full-width">
            <label>Evidencias Fotográficas</label>
            <label className="file-upload-zone" htmlFor="file-input">
              <span className="card-icon"><Icon name="camera" /></span>
              <strong>Tomar o adjuntar fotografías</strong><small>Seleccione imágenes de los contadores · {images.length} adjuntas</small>
              <input
                id="file-input"
                type="file"
                accept="image/*"
                capture="environment"
                multiple
                onChange={handleImageChange}
                className="visually-hidden"
                disabled={loading}
              />
            </label>

            {/* Galería de Miniautras / Thumbnails en Vivo */}
            {images.length > 0 && (
              <div className="preview-gallery">
                {images.map((file, idx) => (
                  <div key={idx} className="image-preview-card">
                    <img src={URL.createObjectURL(file)} alt={`Foto ${idx + 1}`} />
                    <button
                      type="button"
                      className="btn-remove-img" aria-label={`Quitar foto ${idx + 1}`}
                      onClick={() => removeImage(idx)}
                      disabled={loading}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <button
          type="submit"
          className="btn-login"
          style={{ marginTop: '24px' }}
          disabled={loading}
        >
          {loading ? 'Guardando Registro en Servidor...' : 'Finalizar y Guardar Lectura'}
        </button>
      </form>
    </div>
  );
};

export default ReadingForm;