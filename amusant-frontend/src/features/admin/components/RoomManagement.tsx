import { useState, type FormEvent } from 'react';
import Icon from '../../../components/Icon';
import { useRoomManagement, type SalaAdmin } from '../hooks/useRoomManagement';
import { useUserManagement } from '../hooks/useUserManagement';
import AdminDialog from './AdminDialog';

type Editor = { mode: 'room'; room?: SalaAdmin } | { mode: 'assignment'; room: SalaAdmin };

export default function RoomManagement() {
  const { salas, loading, error, importCSV, assignUsersToSala, saveRoom, refreshSalas } = useRoomManagement();
  const { users, loading: usersLoading } = useUserManagement();
  const [editor, setEditor] = useState<Editor | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [search, setSearch] = useState('');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  const open = (next: Editor) => {
    setFormError('');
    setSearch('');
    setSelected(next.room?.asignaciones_usuarios ?? []);
    setEditor(next);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editor || busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setFormError('');
    try {
      if (editor.mode === 'assignment') {
        await assignUsersToSala(editor.room, selected);
      } else {
        await saveRoom(editor.room?.id, {
          nombre: String(form.get('nombre')), ubicacion: String(form.get('ubicacion')),
          descripcion: String(form.get('descripcion')),
        });
      }
      setEditor(null);
    } catch (failure) {
      setFormError(failure instanceof Error ? failure.message : 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  };

  const upload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!csvFile || uploading) return;
    const form = event.currentTarget;
    setUploading(true);
    try {
      if (await importCSV(csvFile)) {
        form.reset();
        setCsvFile(null);
      }
    } finally {
      setUploading(false);
    }
  };

  const existing = editor?.room?.asignaciones_usuarios ?? [];
  const candidates = users.filter((user) =>
    (existing.includes(user.id) || (user.is_active && user.role.toLowerCase() === 'auditor'))
    && (user.username + ' ' + user.first_name + ' ' + user.last_name).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <section className="admin-container">
      <header className="admin-header">
        <div><h1>Gestión de salas</h1><p>Registra ubicaciones y controla quién puede capturar lecturas en cada sala.</p></div>
        <button className="btn-login compact-button" onClick={() => open({ mode: 'room' })}>Crear sala</button>
      </header>
      {loading && <p role="status">Cargando salas…</p>}
      {error && <div className="error-alert" role="alert">{error} <button className="btn-back" onClick={refreshSalas}>Reintentar</button></div>}
      {!loading && !error && <div className="admin-table-wrapper">
        <table className="admin-table">
          <thead><tr><th>Sala</th><th>Ubicación</th><th>Máquinas</th><th>Asignaciones</th><th>Acciones</th></tr></thead>
          <tbody>
            {salas.length === 0 && <tr><td className="table-empty" colSpan={5}>Crea una sala o importa un archivo CSV para comenzar.</td></tr>}
            {salas.map((room) => <tr key={room.id}>
              <td><strong>{room.nombre}</strong></td><td>{room.ubicacion || '—'}</td>
              <td>{room.total_maquinas}</td><td>{room.asignaciones_usuarios.length}</td>
              <td><div className="row-actions">
                <button className="btn-back" onClick={() => open({ mode: 'room', room })}>Editar</button>
                <button className="btn-back" onClick={() => open({ mode: 'assignment', room })}>Asignar personal</button>
              </div></td>
            </tr>)}
          </tbody>
        </table>
      </div>}
      <details className="import-panel">
        <summary><Icon name="file" /> Importar salas desde CSV</summary>
        <p>Usa las columnas <code>nombre</code>, <code>ubicacion</code> y <code>descripcion</code>.</p>
        <form onSubmit={upload} className="import-form">
          <input type="file" aria-label="Archivo CSV de salas" accept=".csv" onChange={(event) => setCsvFile(event.target.files?.[0] ?? null)} />
          <button type="submit" className="btn-login compact-button" disabled={!csvFile || uploading}>{uploading ? 'Importando…' : 'Importar'}</button>
        </form>
      </details>

      {editor && <AdminDialog title={editor.mode === 'assignment' ? 'Personal · ' + editor.room.nombre : editor.room ? 'Editar sala' : 'Crear sala'} busy={busy} onClose={() => setEditor(null)}>
        <form onSubmit={submit} className="catalog-form">
          {editor.mode === 'room' ? <>
            <label className="form-group">Nombre<input name="nombre" required maxLength={100} defaultValue={editor.room?.nombre} /></label>
            <label className="form-group">Ubicación<input name="ubicacion" maxLength={200} defaultValue={editor.room?.ubicacion ?? ''} /></label>
            <label className="form-group">Descripción<textarea name="descripcion" defaultValue={editor.room?.descripcion ?? ''} /></label>
          </> : <>
            <p>Selecciona los auditores con acceso a esta sala. Los cambios se aplican al guardar.</p>
            <label className="form-group">Buscar personal<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
            <p role="status">{selected.length} personas seleccionadas</p>
            <div className="assignment-list">
              {usersLoading && <p role="status">Cargando personal…</p>}
              {!usersLoading && !candidates.length && <p>No hay auditores que coincidan con la búsqueda.</p>}
              {candidates.map((user) => <label key={user.id}>
                <input type="checkbox" checked={selected.includes(user.id)} disabled={busy}
                  onChange={(event) => setSelected(event.target.checked ? [...selected, user.id] : selected.filter((id) => id !== user.id))} />
                <span><strong>{user.first_name || user.last_name ? user.first_name + ' ' + user.last_name : user.username}</strong>
                  <small>@{user.username} · {user.role}{!user.is_active && ' · Inactivo'}</small></span>
              </label>)}
            </div>
          </>}
          {formError && <div className="error-alert" role="alert">{formError}</div>}
          <div className="row-actions">
            <button type="button" className="btn-back" disabled={busy} onClick={() => setEditor(null)}>Cancelar</button>
            <button className="btn-login compact-button" disabled={busy || (editor.mode === 'assignment' && usersLoading)}>
              {busy ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      </AdminDialog>}
    </section>
  );
}
