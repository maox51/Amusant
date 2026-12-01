import { useEffect, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import axiosClient from '../../../api/axiosClient';
import { apiError } from '../../../api/apiError';
import type { Sala, Tragamonedas } from '../../../types';
import AdminDialog from './AdminDialog';

type MachineType = Tragamonedas['tipo_maquina_detalle'];
type Editor =
  | { kind: 'type'; record?: MachineType }
  | { kind: 'machine'; record?: Tragamonedas }
  | { kind: 'delete-type'; record: MachineType };

export default function MachineCatalog() {
  const [types, setTypes] = useState<MachineType[]>([]);
  const [machines, setMachines] = useState<Tragamonedas[]>([]);
  const [rooms, setRooms] = useState<Sala[]>([]);
  const [section, setSection] = useState<'type' | 'machine'>('type');
  const [editor, setEditor] = useState<Editor | null>(null);
  const [search, setSearch] = useState('');
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([
      axiosClient.get<MachineType[]>('rooms/tipo_maquinas/', options),
      axiosClient.get<Tragamonedas[]>('rooms/maquinas/', options),
      axiosClient.get<Sala[]>('rooms/salas/', options),
    ]).then(([typeResponse, machineResponse, roomResponse]) => {
      if (controller.signal.aborted) return;
      setTypes(typeResponse.data);
      setMachines(machineResponse.data);
      setRooms(roomResponse.data);
    }).catch((failure: unknown) => {
      if (!controller.signal.aborted) setError(apiError(failure, 'No se pudo cargar el catálogo.'));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [revision]);

  const reload = () => {
    setError('');
    setLoading(true);
    setRevision((value) => value + 1);
  };

  const open = (next: Editor) => {
    setFormError('');
    setEditor(next);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editor || busy) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const endpoint = editor.kind === 'machine' ? 'rooms/maquinas/' : 'rooms/tipo_maquinas/';
    setBusy(true);
    setFormError('');
    try {
      if (editor.kind === 'delete-type') {
        await axiosClient.delete(endpoint + editor.record.id + '/');
      } else if (editor.record) {
        await axiosClient.patch(endpoint + editor.record.id + '/', fields);
      } else {
        await axiosClient.post(endpoint, fields);
      }
      toast.success(editor.kind === 'delete-type' ? 'Tipo eliminado.' : 'Catálogo actualizado.');
      setEditor(null);
      reload();
    } catch (failure) {
      setFormError(apiError(failure, 'No se pudo actualizar el catálogo.'));
    } finally {
      setBusy(false);
    }
  };

  const match = (value: string) => value.toLowerCase().includes(search.trim().toLowerCase());
  const visibleTypes = types.filter((type) => match(type.nombre + ' ' + (type.descripcion ?? '')));
  const visibleMachines = machines.filter((machine) => match(machine.numero_maquina + ' ' + machine.sala_nombre + ' ' + machine.tipo_maquina_detalle.nombre));

  return (
    <section className="admin-container">
      <header className="admin-header">
        <div><h1>Catálogo de máquinas</h1><p>Clasifica el inventario y prepara las máquinas para la captura de lecturas.</p></div>
        <button className="btn-login compact-button" disabled={loading || !!error || (section === 'machine' && (!types.length || !rooms.length))}
          onClick={() => open({ kind: section })}>{section === 'type' ? 'Crear tipo' : 'Registrar máquina'}</button>
      </header>
      <div className="catalog-toolbar">
        <div className="segmented" aria-label="Sección del catálogo">
          <button aria-pressed={section === 'type'} onClick={() => setSection('type')}>Tipos de máquinas</button>
          <button aria-pressed={section === 'machine'} onClick={() => setSection('machine')}>Inventario</button>
        </div>
        <label className="form-group"><span className="visually-hidden">Buscar en el catálogo</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar en el catálogo" /></label>
      </div>
      {loading && <p role="status">Cargando catálogo…</p>}
      {error && <div className="error-alert" role="alert">{error} <button className="btn-back" onClick={reload}>Reintentar</button></div>}
      {!loading && !error && section === 'machine' && (!types.length || !rooms.length) && <p>Para registrar una máquina, primero crea una sala y un tipo de máquina.</p>}
      {!loading && !error && <div className="admin-table-wrapper">
        {section === 'type' ? <table className="admin-table">
          <thead><tr><th>Tipo</th><th>Descripción</th><th>Acciones</th></tr></thead>
          <tbody>
            {!visibleTypes.length && <tr><td className="table-empty" colSpan={3}>{search ? 'No hay coincidencias.' : 'Todavía no hay tipos de máquinas.'}</td></tr>}
            {visibleTypes.map((type) => <tr key={type.id}>
              <td><strong>{type.nombre}</strong></td><td>{type.descripcion || '—'}</td>
              <td><div className="row-actions">
                <button className="btn-back" onClick={() => open({ kind: 'type', record: type })}>Editar</button>
                <button className="btn-back" onClick={() => open({ kind: 'delete-type', record: type })}>Eliminar</button>
              </div></td>
            </tr>)}
          </tbody>
        </table> : <table className="admin-table">
          <thead><tr><th>Código</th><th>Sala</th><th>Tipo</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>
            {!visibleMachines.length && <tr><td className="table-empty" colSpan={5}>{search ? 'No hay coincidencias.' : 'Todavía no hay máquinas registradas.'}</td></tr>}
            {visibleMachines.map((machine) => <tr key={machine.id}>
              <td><strong>{machine.numero_maquina}</strong></td><td>{machine.sala_nombre}</td>
              <td>{machine.tipo_maquina_detalle.nombre}</td><td>{machine.estado.toLowerCase()}</td>
              <td><button className="btn-back" onClick={() => open({ kind: 'machine', record: machine })}>Editar</button></td>
            </tr>)}
          </tbody>
        </table>}
      </div>}
      {editor && <AdminDialog title={editor.kind === 'delete-type' ? 'Eliminar tipo' : editor.kind === 'type'
        ? (editor.record ? 'Editar tipo de máquina' : 'Crear tipo de máquina')
        : (editor.record ? 'Editar máquina' : 'Registrar máquina')} busy={busy} onClose={() => setEditor(null)}>
        <form className="catalog-form" onSubmit={submit}>
          {editor.kind === 'type' && <>
            <label className="form-group">Nombre<input name="nombre" maxLength={100} required defaultValue={editor.record?.nombre} /></label>
            <label className="form-group">Descripción<textarea name="descripcion" defaultValue={editor.record?.descripcion ?? ''} /></label>
          </>}
          {editor.kind === 'machine' && <>
            <label className="form-group">Código de máquina<input name="numero_maquina" maxLength={10} required defaultValue={editor.record?.numero_maquina} /></label>
            <label className="form-group">Sala<select name="sala" aria-label="Sala" required defaultValue={editor.record?.sala ?? ''}>
              <option value="" disabled>Seleccionar sala</option>
              {rooms.map((room) => <option key={room.id} value={room.id}>{room.nombre}</option>)}
            </select></label>
            <label className="form-group">Tipo<select name="tipo_maquina" aria-label="Tipo" required defaultValue={editor.record?.tipo_maquina ?? ''}>
              <option value="" disabled>Seleccionar tipo</option>
              {types.map((type) => <option key={type.id} value={type.id}>{type.nombre}</option>)}
            </select></label>
            <label className="form-group">Estado<select name="estado" aria-label="Estado" defaultValue={editor.record?.estado ?? 'ACTIVO'}>
              <option value="ACTIVO">Activo</option><option value="INACTIVO">Inactivo</option><option value="MANTENIMIENTO">Mantenimiento</option>
            </select></label>
          </>}
          {editor.kind === 'delete-type' && <p>¿Eliminar el tipo <strong>{editor.record.nombre}</strong>?</p>}
          {formError && <div className="error-alert" role="alert">{formError}</div>}
          <div className="row-actions">
            <button type="button" className="btn-back" disabled={busy} onClick={() => setEditor(null)}>Cancelar</button>
            <button className="btn-login compact-button" disabled={busy}>{busy ? 'Guardando…' : editor.kind === 'delete-type' ? 'Eliminar' : 'Guardar'}</button>
          </div>
        </form>
      </AdminDialog>}
    </section>
  );
}
