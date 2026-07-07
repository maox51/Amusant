import { useState, useEffect } from 'react';
import axiosClient from '../../../api/axiosClient';
import { type Tragamonedas } from '../../../types';

export const useMachines = (roomId: number | null) => {
  const [machines, setMachines] = useState<Tragamonedas[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // If no room is selected, we do not execute the request.
    if (!roomId) return;

    const fetchMachines = async () => {
      try {
        setLoading(true);
        setError(null);
        // We consume the endpoint by filtering by the selected room
        const response = await axiosClient.get<Tragamonedas[]>(`rooms/maquinas/?sala=${roomId}`);
        setMachines(response.data);
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Error al cargar el inventario de la sala.');
      } finally {
        setLoading(false);
      }
    };

    fetchMachines();
  }, [roomId]); // It automatically reruns if the roomId changes

  return { machines, loading, error };
};