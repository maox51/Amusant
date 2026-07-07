import React from 'react';
import { useRooms } from '../hooks/useRooms';

interface RoomSelectorProps {
    onSelectRoom: (roomId: number) => void;
}

const RoomSelector: React.FC<RoomSelectorProps> = ({onSelectRoom }) => {
    const { rooms, loading, error } = useRooms();

    if(loading) return <div className='spinner'>Cargando salas asignadas</div>;
    if(error) return <div className='error-alert'>{error}</div>;

    return (
        <div className='room-selector-container'>
            <h2>Seleccione la sala a cargo</h2>
            <p>A continuacion se muestran las salas asignadas a su perfil:</p>

            <div className='rooms-grid'>
                {rooms.map((room) => (
                    <div
                    key={room.id}
                    className='room-card'
                    onClick={() => onSelectRoom(room.id)}
                    >
                    
                        <h3>{room.nombre}</h3>
                        <p>{room.ubicacion}</p>
                        <span className='bagde'>
                            {room.total_maquina} Maquinas intaladas
                        </span>
                    </div>
                ))}
                {rooms.length === 0 && (
                    <p>No tiene ninguna sala asignada</p>
                )}                

            </div>

        </div>
            
    );

};

export default RoomSelector;

