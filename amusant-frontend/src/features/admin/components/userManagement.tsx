// src/features/admin/components/UserManagement.tsx
import React, { useState } from 'react';
import { useUserManagement, type CreateUserData } from '../hooks/useUserManagement';
import { type User } from '../../../types';

const UserManagement: React.FC = () => {
  const { users, loading, createUser, toggleUserActive, deleteUser, resetPassword } = useUserManagement();

  // Modales
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedUserForPass, setSelectedUserForPass] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const [formData, setFormData] = useState<CreateUserData>({
    username: '',
    first_name: '',
    last_name: '',
    email: '',
    role: 'auditor',
    password: '',
  });

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await createUser(formData);
    if (success) {
      setShowCreateModal(false);
      setFormData({ username: '', first_name: '', last_name: '', email: '', role: 'auditor', password: '' });
    }
  };

  const handleResetPassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForPass) return;
    const success = await resetPassword(selectedUserForPass.id, newPassword);
    if (success) {
      setSelectedUserForPass(null);
      setNewPassword('');
    }
  };

  return (
    <div className="admin-container">
      <div className="admin-header">
        <div>
          <div className="eyebrow">ADMINISTRACIÓN</div><h2 style={{ margin: 0 }}>Gestión de usuarios y roles</h2>
          <p style={{ color: 'var(--text-muted)', margin: '4px 0 0' }}>
            Control de accesos y perfiles del personal de la red de casinos.
          </p>
        </div>
        <button
          className="btn-login"
          style={{ width: 'auto', padding: '10px 20px' }}
          onClick={() => setShowCreateModal(true)}
        >
          + Crear Nuevo Usuario
        </button>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Cargando usuarios del sistema...</p>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Nombre Completo</th>
                <th>Estado</th>
                <th>Rol Asignado</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 && <tr><td colSpan={5} className="table-empty">No hay usuarios registrados.</td></tr>}
              {users.map((u) => (
                <tr key={u.id}>
                  <td><strong>{u.username}</strong></td>
                  <td>{u.first_name} {u.last_name}</td>
                  <td>
                    <span style={{
                      color: u.is_active ? '#137b58' : '#b9364e',
                      fontWeight: 600,
                      fontSize: '12px'
                    }}>
                      {u.is_active ? '● Activo' : '○ Inactivo'}
                    </span>
                  </td>
                  <td>
                    <span className={`role-badge ${u.role?.toLowerCase()}`}>
                      {u.role}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      {/* Botón Cambiar Contraseña */}
                      <button
                        onClick={() => setSelectedUserForPass(u)}
                        title="Cambiar Contraseña"
                        style={{ background: 'rgba(99, 102, 241, 0.15)', border: '1px solid rgba(99, 102, 241, 0.3)', color: '#365b96', borderRadius: '6px', padding: '6px 10px', cursor: 'pointer', fontSize: '12px' }}
                      >
                        Contraseña
                      </button>

                      {/* Botón Desactivar / Activar */}
                      <button
                        onClick={() => toggleUserActive(u.id, u.is_active)}
                        title={u.is_active ? 'Desactivar Cuenta' : 'Activar Cuenta'}
                        style={{
                          background: u.is_active ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                          border: `1px solid ${u.is_active ? 'rgba(245, 158, 11, 0.3)' : 'rgba(16, 185, 129, 0.3)'}`,
                          color: u.is_active ? '#825713' : '#137b58',
                          borderRadius: '6px',
                          padding: '6px 10px',
                          cursor: 'pointer',
                          fontSize: '12px'
                        }}
                      >
                        {u.is_active ? 'Inactivar' : 'Activar'}
                      </button>

                      {/* Botón Eliminar */}
                      <button
                        onClick={() => deleteUser(u.id, u.username)}
                        title="Eliminar Usuario"
                        style={{ background: 'rgba(244, 63, 94, 0.15)', border: '1px solid rgba(244, 63, 94, 0.3)', color: '#b9364e', borderRadius: '6px', padding: '6px 10px', cursor: 'pointer', fontSize: '12px' }}
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL CREACIÓN */}
      {showCreateModal && (
        <div className="login-wrapper" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 100 }}>
          <div className="login-card" style={{ maxWidth: '500px' }}>
            <h3>Crear Usuario del Sistema</h3>
            <form onSubmit={handleCreateSubmit} className="login-form">
              <div className="form-group">
                <label>Nombre de Usuario (Login)</label>
                <input
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div className="form-group">
                  <label>Nombre</label>
                  <input
                    type="text"
                    required
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Apellido</label>
                  <input
                    type="text"
                    required
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Rol en el Sistema</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                  style={{ width: '100%', padding: '12px', borderRadius: '8px', background: '#ffffff', color: 'var(--text-main)', border: '1px solid var(--border-color)' }}
                >
                  <option value="auditor">Auditor de Sala</option>
                  <option value="encargado">Encargado de Operaciones</option>
                  <option value="admin">Administrador Global</option>
                </select>
              </div>
              <div className="form-group">
                <label>Contraseña Acceso</label>
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                <button type="submit" className="btn-login">Guardar Usuario</button>
                <button
                  type="button"
                  className="btn-back"
                  onClick={() => setShowCreateModal(false)}
                  style={{ width: '100%', margin: 0 }}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CAMBIAR CONTRASEÑA */}
      {selectedUserForPass && (
        <div className="login-wrapper" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 100 }}>
          <div className="login-card" style={{ maxWidth: '400px' }}>
            <h3>Cambiar Contraseña</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
              Usuario: <strong>{selectedUserForPass.username}</strong>
            </p>
            <form onSubmit={handleResetPassSubmit} className="login-form">
              <div className="form-group">
                <label>Nueva Contraseña</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Mínimo 6 caracteres"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                <button type="submit" className="btn-login">Actualizar Clave</button>
                <button
                  type="button"
                  className="btn-back"
                  onClick={() => setSelectedUserForPass(null)}
                  style={{ width: '100%', margin: 0 }}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;