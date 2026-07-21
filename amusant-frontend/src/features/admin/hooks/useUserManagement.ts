import { useState, useEffect } from 'react';
import axiosClient from '../../../api/axiosClient';
import toast from 'react-hot-toast';
import { type User } from '../../../types';

export interface CreateUserData {
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  role: 'ADMIN' | 'AUDITOR' | 'ENCARGADO';
  password?: string;
}

export const useUserManagement = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await axiosClient.get<User[]>('auth/admin-users/');
      setUsers(response.data);
    } catch (err: any) {
      toast.error('Error al cargar la lista de usuarios.');
    } finally {
      setLoading(false);
    }
  };

  const createUser = async (userData: CreateUserData) => {
    try {
      await axiosClient.post('auth/admin-users/', userData);
      toast.success(`Usuario ${userData.username} creado exitosamente.`);
      fetchUsers(); // Recargamos el listado
      return true;
    } catch (err: any) {
    console.log("Error response de Django:", err.response?.data);
    
    // Capturamos los errores de validación de campos de Django
    if (err.response?.data) {
      const fieldErrors = Object.entries(err.response.data)
        .map(([field, msgs]: [string, any]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : msgs}`)
        .join(' | ');
      toast.error(`Error 400: ${fieldErrors}`);
    } else {
      toast.error('Error al registrar el usuario.');
    }
    return false;
   }
  };

  const toggleUserActive = async (userId: number, currentStatus: boolean) => {
    try {
      const response = await axiosClient.patch(`auth/admin-users/${userId}/toggle-active/`);
      toast.success(response.data.detail);
      fetchUsers();
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Error al cambiar estado del usuario.';
      toast.error(msg);
    }
  };

  // Eliminar usuario
  const deleteUser = async (userId: number, username: string) => {
    if (!window.confirm(`¿Está seguro de eliminar permanentemente al usuario ${username}?`)) {
      return;
    }
    try {
      await axiosClient.delete(`auth/admin-users/${userId}/`);
      toast.success(`Usuario ${username} eliminado.`);
      fetchUsers();
    } catch (err: any) {
      toast.error('Error al eliminar el usuario.');
    }
  };

  // Restablecer Contraseña
  const resetPassword = async (userId: number, newPass: string) => {
    try {
      const response = await axiosClient.post(`auth/admin-users/${userId}/reset-password/`, {
        new_password: newPass,
      });
      toast.success(response.data.detail);
      return true;
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Error al actualizar contraseña.';
      toast.error(msg);
      return false;
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  return { users, loading, createUser, toggleUserActive, deleteUser, resetPassword, refreshUsers: fetchUsers };
};