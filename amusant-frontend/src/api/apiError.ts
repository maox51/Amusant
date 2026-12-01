import { isAxiosError } from 'axios';

const labels: Record<string, string> = {
  nombre: 'Nombre', ubicacion: 'Ubicación', descripcion: 'Descripción',
  numero_maquina: 'Código de máquina', tipo_maquina: 'Tipo', sala: 'Sala', estado: 'Estado',
  coin_in: 'Coin In', coin_out: 'Coin Out', jackpot: 'Jackpot',
  user_ids: 'Personal', previous_user_ids: 'Asignaciones',
};

export function apiError(error: unknown, fallback: string): string {
  if (!isAxiosError(error)) return fallback;
  const data = error.response?.data;
  if (!data || typeof data !== 'object') return fallback;
  return Object.entries(data).flatMap(([field, value]) => {
    const message = Array.isArray(value)
      ? value.filter((entry): entry is string => typeof entry === 'string').join(' ')
      : typeof value === 'string' ? value : '';
    if (!message) return [];
    return [labels[field] ? labels[field] + ' · ' + message : message];
  }).join(' ') || fallback;
}
