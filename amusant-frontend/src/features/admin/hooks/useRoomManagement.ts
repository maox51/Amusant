import { useState, useEffect } from 'react';
import axiosClient from '../../../api/axiosClient';
import toast from 'react-hot-toast';

export interface SalaAdmin {
  id: number;
  nombre: string;
  ubicacion?: string;
  descripcion?: string;
  total_maquinas?: number;
  asignaciones_usuarios?: number[]; // Lista de IDs de usuarios asignados
}

export const useRoomManagement = () => {
  const [salas, setSalas] = useState<SalaAdmin[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchSalas = async () => {
    try {
      setLoading(true);
      const response = await axiosClient.get<SalaAdmin[]>('rooms/admin-rooms/');
      setSalas(response.data);
    } catch (err: any) {
      toast.error('Error al cargar la lista de salas.');
    } finally {
      setLoading(false);
    }
  };

  // Carga Masiva CSV
  const importCSV = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axiosClient.post('rooms/admin-rooms/import-csv/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(response.data.detail);
      fetchSalas();
      return true;
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Error al procesar el archivo CSV.';
      toast.error(msg);
      return false;
    }
  };

  // Asignar Usuarios a Sala
  const assignUsersToSala = async (salaId: number, userIds: number[]) => {
    try {
      const response = await axiosClient.post(`rooms/admin-rooms/${salaId}/assign-users/`, {
        user_ids: userIds,
      });
      toast.success(response.data.detail);
      fetchSalas();
      return true;
    } catch (err: any) {
      toast.error('Error al actualizar asignaciones de la sala.');
      return false;
    }
  };

  useEffect(() => {
    fetchSalas();
  }, []);

  return { salas, loading, importCSV, assignUsersToSala, refreshSalas: fetchSalas };
};