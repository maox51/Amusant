import React from 'react';
import toast from 'react-hot-toast';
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
    loading, analyzing, error, handleSubmitReading, extractDataWithIA
  } = useCaptureReading(machineId, async () => {
    toast.success('✓ Lectura y evidencias guardadas con éxito', { duration: 4000 });
    onSuccess();
  });

  // Estilo inline para el input cuando la IA lo haya llenado (opcional, para UX)
  const inputStyle = analyzing ? { border: '1px solid var(--primary)', opacity: 0.7 } : {};

  return (
    <div className="capture-container">
      <button className="btn-back" onClick={onBack} style={{ marginBottom: '16px' }}>
        ← Volver a Máquinas
      </button>

      <h2 style={{ marginTop: 0 }}>Registro de Contadores</h2>
      <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
        Ingrese con precisión los valores de los contadores e inserte las evidencias fotográficas.
      </p>

      <form onSubmit={handleSubmitReading}>
        {error && <div className="login-error-alert">{error}</div>}

        <div className="capture-grid">
          <div className="form-group">
            <label htmlFor="coinIn">Coin In </label>
            <input
              id="coinIn"
              type="number"
              step="0.01"
              placeholder="0.00"
              value={coinIn}
              onChange={(e) => setCoinIn(e.target.value)}
              disabled={loading || analyzing}
              required
              style={inputStyle}
            />
          </div>

          <div className="form-group">
            <label htmlFor="coinOut">Coin Out </label>
            <input
              id="coinOut"
              type="number"
              step="0.01"
              placeholder="0.00"
              value={coinOut}
              onChange={(e) => setCoinOut(e.target.value)}
              disabled={loading || analyzing}
              required
              style={inputStyle}
            />
          </div>

          <div className="form-group">
            <label htmlFor="jackpot">Jackpot </label>
            <input
              id="jackpot"
              type="number"
              step="0.01"
              placeholder="0.00"
              value={jackpot}
              onChange={(e) => setJackpot(e.target.value)}
              disabled={loading || analyzing}
              required
              style={inputStyle}
            />
          </div>

          <div className="form-group full-width">
            <label htmlFor="observaciones">Observaciones (Opcional)</label>
            <textarea
              id="observaciones"
              className="form-control"
              placeholder=""
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              disabled={loading || analyzing}
            />
          </div>

          {/* Carga de Imágenes con Previsualización Real */}
          <div className="form-group full-width">
            <label>Evidencias Fotográficas</label>
            <div className="file-upload-zone" onClick={() => document.getElementById('file-input')?.click()}>
              <span style={{ fontSize: '28px' }}></span>
              <p>Tocar aquí para tomar o adjuntar fotografías</p>
              <input
                id="file-input"
                type="file"
                accept="image/*"
                capture="environment"
                multiple
                onChange={handleImageChange}
                style={{ display: 'none' }}
                disabled={loading || analyzing}
              />
            </div>

            {/* Galería de Miniaturas / Thumbnails en Vivo */}
            {images.length > 0 && (
              <div className="preview-gallery">
                {images.map((file, idx) => (
                  <div key={idx} className="image-preview-card" style={{ position: 'relative' }}>
                    <img src={URL.createObjectURL(file)} alt={`Foto ${idx + 1}`} style={{ display: 'block' }} />
                    
                    {/* Botón de Borrar original */}
                    <button 
                      type="button" 
                      className="btn-remove-img"
                      onClick={() => removeImage(idx)} 
                      disabled={loading || analyzing}
                    >
                      ✕
                    </button>

                    {/* NUEVO BOTÓN DE IA SOBRE LA IMAGEN */}
                    <button
                      type="button"
                      onClick={() => extractDataWithIA(file)}
                      disabled={loading || analyzing}
                      style={{
                        position: 'absolute',
                        bottom: '8px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: 'var(--primary, #6366f1)',
                        color: 'white',
                        border: 'none',
                        padding: '6px 10px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.5)',
                        whiteSpace: 'nowrap',
                        zIndex: 10
                      }}
                    >
                      Usar IA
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
          style={{ marginTop: '24px', background: 'linear-gradient(135deg, #10b981, #059669)' }} 
          disabled={loading || analyzing}
        >
          {loading ? 'Guardando Registro en Servidor...' : analyzing ? 'Analizando imagen...' : 'Finalizar y Guardar Lectura'}
        </button>
      </form>
    </div>
  );
};

export default ReadingForm;