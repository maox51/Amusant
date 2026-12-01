import Icon from '../../../components/Icon';
import React, { useState } from 'react';
import { useRoomManagement, type SalaAdmin } from '../hooks/useRoomManagement';
import { useUserManagement } from '../hooks/useUserManagement';

const RoomManagement: React.FC = () => {
  const { salas, loading, importCSV, assignUsersToSala } = useRoomManagement();
  const { users } = useUserManagement(); // Obtenemos la lista de usuarios para el selector

  const [selectedSala, setSelectedSala] = useState<SalaAdmin | null>(null);
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Abrir Modal de Asignación
  const handleOpenAssignModal = (sala: SalaAdmin) => {
    setSelectedSala(sala);
    // Pre-seleccionamos los usuarios actualmente asignados
    setSelectedUserIds(sala.asignaciones_usuarios || []);
  };

  // Toggle de Checkbox
  const handleUserToggle = (userId: number) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  // Guardar Asignaciones
  const handleSaveAssignments = async () => {
    if (!selectedSala) return;
    const success = await assignUsersToSala(selectedSala.id, selectedUserIds);
    if (success) {
      setSelectedSala(null);
    }
  };

  // Subir CSV
  const handleCsvUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvFile) return;
    setUploading(true);
    const success = await importCSV(csvFile);
    setUploading(false);
    if (success) {
      setCsvFile(null);
    }
  };

  return (
    <div className="admin-container">
      <div className="eyebrow">ADMINISTRACIÓN</div><h2>Gestión de salas</h2><p>Administre el catálogo de salas y las asignaciones de personal.</p>
      {/* SECCIÓN CARGA MASIVA CSV */}
      <div className="import-panel">
        <h3 style={{ margin: '0 0 8px 0', fontSize: '16px' }}><Icon name="file" /> Importación de salas (CSV)</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '0 0 16px 0' }}>
          El archivo CSV debe incluir las cabeceras: <code>nombre</code>, <code>ubicacion</code>, <code>descripcion</code>.
        </p>
        <form onSubmit={handleCsvUpload} className="import-form">
          <input
            type="file"
            accept=".csv"
            onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
            style={{ color: 'var(--text-main)', fontSize: '13px' }}
          />
          <button
            type="submit"
            disabled={!csvFile || uploading}
            className="btn-login"
            style={{ width: 'auto', padding: '8px 16px' }}
          >
            {uploading ? 'Importando...' : 'Subir e Importar'}
          </button>
        </form>
      </div>

      {/* TABLA DE SALAS */}
      <div className="admin-header">
        <h2 style={{ margin: 0 }}>Salas registradas</h2>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Cargando salas...</p>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nombre de Sala</th>
                <th>Ubicación</th>
                <th style={{ textAlign: 'center' }}>Máquinas</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {salas.length === 0 && <tr><td colSpan={4} className="table-empty">No hay salas registradas.</td></tr>}
              {salas.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.nombre}</strong></td>
                  <td>{s.ubicacion || 'Sin especificar'}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span className="role-badge auditor">{s.total_maquinas || 0} máquinas</span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      onClick={() => handleOpenAssignModal(s)}
                      style={{
                        background: 'rgba(99, 102, 241, 0.15)',
                        border: '1px solid rgba(99, 102, 241, 0.3)',
                        color: '#365b96',
                        borderRadius: '6px',
                        padding: '6px 12px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: 600,
                      }}
                    >
                      Asignar personal
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL ASIGNACIÓN DE PERSONAL */}
      {selectedSala && (
        <div className="login-wrapper" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 100 }}>
          <div className="login-card" style={{ maxWidth: '450px' }}>
            <h3>Asignar Personal a {selectedSala.nombre}</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
              Selecciona los auditores o encargados con permiso para operar en esta sala:
            </p>

            <div style={{ maxHeight: '250px', overflowY: 'auto', margin: '16px 0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {users.map((u) => (
                <label
                  key={u.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    background: '#f4f7fa',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    cursor: 'pointer',
                  }}
                >
                  <div>
                    <strong style={{ display: 'block', fontSize: '14px' }}>{u.username}</strong>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{u.first_name} {u.last_name} ({u.role})</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={selectedUserIds.includes(u.id)}
                    onChange={() => handleUserToggle(u.id)}
                    style={{ width: '18px', height: '18px', accentColor: 'var(--primary)' }}
                  />
                </label>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={handleSaveAssignments} className="btn-login">
                Guardar Asignaciones
              </button>
              <button onClick={() => setSelectedSala(null)} className="btn-back" style={{ width: '100%', margin: 0 }}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoomManagement;