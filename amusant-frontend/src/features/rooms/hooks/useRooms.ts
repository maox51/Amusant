import { useState, useEffect } from 'react';
import axiosClient from '../../../api/axiosClient';
import { type Sala } from '../../../types';

export const useRooms = () => {
    const [rooms, setRooms] = useState<Sala[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    const fetchRooms = async () => {
        try {
            setLoading(true);
            setError(null);

            //It consumes the protected endpoint that filters according to the administrator's role.
            const response  = await axiosClient.get<Sala[]>('rooms/salas/');
            setRooms(response.data);
        }catch( err: any) {
            setError(err.response?.data?.detail || 'Error al cargar las salas asignadas.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRooms();
    }, []);

    return { rooms, loading, error, refetch: fetchRooms };
};


