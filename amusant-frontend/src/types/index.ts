export type UserRole = 'ADMIN' | 'AUDITOR' | 'ENCARGADO' | 'admin' | 'auditor' | 'encargado';

export interface User {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
    email: string;
    role: UserRole;
    is_active: boolean;
    
}

export interface Sala {
    id: number;
    nombre: string;
    ubicacion: string;
    descripcion: string;
    total_maquinas: number;
    fecha_creacion: string;
}

export interface Tragamonedas {
    id: number;
    numero_maquina: string;
    tipo_maquina: number;
    tipo_maquina_detalle: {
        id: number;
        nombre: string;
        descripcion: string;
    };
    sala: number;
    sala_nombre: string;
    estado: 'ACTIVO' | 'INACTIVO' | 'MANTENIMIENTO';
}