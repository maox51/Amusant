import React from 'react';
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
  } = useCaptureReading(machineId, onSuccess);

  return (
    <div className="capture-container">
      <button className="btn-back" onClick={onBack} style={{ marginBottom: '16px' }}>
        ← Volver a Máquinas
      </button>

      <h2 style={{ marginTop: 0 }}>Registro de Contadores</h2>
      <p style={{ color: '#8a8f9e', marginBottom: '24px' }}>
        Ingrese con precisión los valores de los contadores e inserte las evidencias fotográficas.
      </p>

      <form onSubmit={handleSubmitReading}>
        {error && <div className="login-error-alert">{error}</div>}

        <div className="capture-grid">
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
              placeholder="Ej: El validador de billetes parpadea o la pantalla presenta líneas tenues..."
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="form-group full-width">
            <label>Evidencias Fotográficas de Contadores</label>
            <div className="file-upload-zone" onClick={() => document.getElementById('file-input')?.click()}>
              <span style={{ fontSize: '24px' }}>📸</span>
              <p>Haga clic para adjuntar imágenes de soporte</p>
              <input
                id="file-input"
                type="file"
                accept="image/*"
                capture="environment"
                multiple
                onChange={handleImageChange}
                style={{ display: 'none' }}
                disabled={loading}
              />
            </div>

            {/* Listado de Archivos Seleccionados */}
            {images.length > 0 && (
              <div className="preview-images-container">
                {images.map((file, idx) => (
                  <div key={idx} className="image-preview-badge">
                    📄 {file.name.substring(0, 15)}...
                    <button type="button" onClick={() => removeImage(idx)} disabled={loading}>✕</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <button 
          type="submit" 
          className="btn-login" 
          style={{ marginTop: '24px', backgroundColor: '#4caf50' }} 
          disabled={loading}
        >
          {loading ? 'Guardando Registro en Servidor...' : 'Finalizar y Guardar Lectura'}
        </button>
      </form>
    </div>
  );
};

export default ReadingForm;