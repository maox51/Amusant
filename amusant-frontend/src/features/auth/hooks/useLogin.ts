import { useState } from 'react';
import axiosClient from '../../../api/axiosClient';
import { useAuth } from '../../../context/AuthContext';
import { type User } from '../../../types';

interface LoginResponse {
  access: string;
  refresh: string;
  user: User;
}

export const useLogin = () => {
  const { login: authLogin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLoginSubmit = async (username: string, psw: string) => {
    setLoading(true);
    setError(null);

    try {
      // POST request to the backend authentication endpoint
      const response = await axiosClient.post<LoginResponse>('auth/login/', {
        username: username,
        password: psw,
      });

      const { access, user } = response.data;
      
      // We saved the session in the global context
      authLogin(access, user);
      return true;
    } catch (err: any) {
      // We captured the structured error of Django REST Framework
      const errorMsg = err.response?.data?.detail || 'Credenciales inválidas. Intente nuevamente.';
      setError(errorMsg);
      return false;
    } finally {
      setLoading(false);
    }
  };

  return { handleLoginSubmit, loading, error };
};