import { useState, useEffect, useCallback } from 'react';
import axiosClient from '../../../api/axiosClient';
import { apiError } from '../../../api/apiError';
import toast from 'react-hot-toast';

type RoomFields = { nombre: string; ubicacion: string | null; descripcion: string | null };

export interface SalaAdmin extends RoomFields {
  id: number;
  total_maquinas: number;
  asignaciones_usuarios: number[];
}

export function useRoomManagement() {
  const [salas, setSalas] = useState<SalaAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refreshSalas = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axiosClient.get<SalaAdmin[]>('rooms/admin-rooms/');
      setSalas(response.data);
    } catch (failure) {
      setError(apiError(failure, 'No se pudo cargar la lista de salas.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refreshSalas(); }, [refreshSalas]);

  async function importCSV(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await axiosClient.post('rooms/admin-rooms/import-csv/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(response.data.detail);
      await refreshSalas();
      return true;
    } catch (failure) {
      toast.error(apiError(failure, 'No se pudo importar el archivo CSV.'));
      return false;
    }
  }

  async function assignUsersToSala(room: SalaAdmin, userIds: number[]) {
    try {
      const response = await axiosClient.post('rooms/admin-rooms/' + room.id + '/assign-users/', {
        user_ids: userIds, previous_user_ids: room.asignaciones_usuarios,
      });
      toast.success(response.data.detail);
      await refreshSalas();
    } catch (failure) {
      await refreshSalas();
      throw new Error(apiError(failure, 'No se pudieron guardar las asignaciones.'));
    }
  }

  async function saveRoom(id: number | undefined, data: RoomFields) {
    try {
      if (id === undefined) await axiosClient.post('rooms/admin-rooms/', data);
      else await axiosClient.patch('rooms/admin-rooms/' + id + '/', data);
      toast.success(id === undefined ? 'Sala creada.' : 'Sala actualizada.');
      await refreshSalas();
    } catch (failure) {
      throw new Error(apiError(failure, 'No se pudo guardar la sala.'));
    }
  }

  return { salas, loading, error, importCSV, assignUsersToSala, saveRoom, refreshSalas };
}
