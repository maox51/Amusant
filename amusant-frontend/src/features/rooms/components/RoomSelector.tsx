import Icon from '../../../components/Icon';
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
            <div className="eyebrow">OPERACIONES</div><h2>Salas asignadas <span className="count-tag">{rooms.length}</span></h2>
            <p>Seleccione una sala para consultar sus máquinas y registrar una lectura.</p>

            <div className='rooms-grid'>
                {rooms.map((room) => (
                    <button type="button"
                    key={room.id}
                    className='room-card'
                    onClick={() => onSelectRoom(room.id)}
                    >
                    
                        <div className="card-top"><span className="card-icon"><Icon name="building" /></span><Icon name="arrow" /></div><h3>{room.nombre}</h3>
                        <p><Icon name="pin" /> {room.ubicacion}</p>
                        <span className='badge'>
                            {room.total_maquinas} máquinas instaladas
                        </span>
                    </button>
                ))}
                {rooms.length === 0 && (
                    <div className="empty-state"><Icon name="building" /><h3>No hay salas asignadas</h3><p>Las salas asignadas a su perfil aparecerán aquí.</p></div>
                )}                

            </div>

        </div>
            
    );

};

export default RoomSelector;

