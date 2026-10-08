import { useState } from 'react';
import Modal from '../../../reusable/Modal/Modal';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import Button from '../../../reusable/Button/Button';
import { useModal } from '../../../../context/ModalContext';
import './ReorderEventModal.css';
import { meetsEventRequirements } from '../../../../utils/helpers';
import { auth } from '../../../../firebase';
import { useUser } from '../../../../context/UserContext';

export default function ReorderEventModal({
    preferences,
    setPreferences,
    events,
    prevEvents,
}) {
    const { closeModal } = useModal();
    const { user } = useUser();
    const [localPrefs, setLocalPrefs] = useState(
        preferences.filter((p) => p.rank != -1),
    );
    const [backups, setBackups] = useState(
        preferences.filter((p) => p.rank == -1),
    );

    const handleDragEnd = (result) => {
        if (!result.destination) return;

        const reordered = Array.from(localPrefs);
        const [moved] = reordered.splice(result.source.index, 1);
        reordered.splice(result.destination.index, 0, moved);

        const ranked = reordered.map((pref, idx) => ({
            ...pref,
            rank: idx + 1,
        }));

        setLocalPrefs(ranked);
    };

    const moveToBackup = (eventId) => {
        const eventPref = localPrefs.find((p) => p.eventId === eventId);
        if (!eventPref) return;

        const movedRank = eventPref.rank;

        const updatedPrefs = localPrefs
            .filter((p) => p.eventId !== eventId)
            .map((p) => (p.rank > movedRank ? { ...p, rank: p.rank - 1 } : p))
            .sort((a, b) => a.rank - b.rank);

        setLocalPrefs(updatedPrefs);
        setBackups((prev) => [...prev, { ...eventPref, rank: -1 }]);
    };

    const moveToPreferences = (eventId) => {
        const eventBackup = backups.find((b) => b.eventId === eventId);
        setBackups((prev) => prev.filter((b) => b.eventId != eventId));
        setLocalPrefs((prev) => [
            ...prev,
            {
                ...eventBackup,
                rank: prev.length + 1,
            },
        ]);
    };

    const savePreferences = () => {
        setPreferences([...localPrefs, ...backups]);
        closeModal();
    };

    return (
        <Modal
            title="Reorder preferences"
            actions={
                <Button text="Save" type="accent" onClick={savePreferences} />
            }
        >
            <p>You are more likely to receive higher-ranked events</p>
            <h4 style={{ margin: '10px 0' }}>Ranked</h4>

            {localPrefs.length == 0 ? (
                <p>Press the up arrow on an event to move it here</p>
            ) : (
                <DragDropContext onDragEnd={handleDragEnd}>
                    <Droppable droppableId="preferences-list">
                        {(provided) => (
                            <div
                                {...provided.droppableProps}
                                ref={provided.innerRef}
                                className="preferences-list"
                            >
                                {localPrefs.map((preference, index) => {
                                    const event = events.find(
                                        (e) => e.id === preference.eventId,
                                    );
                                    const displayName = `${event.name}${
                                        event.shiftEventId
                                            ? ` (shift ${event.shift})`
                                            : ''
                                    }`;

                                    return (
                                        <Draggable
                                            key={preference.eventId}
                                            draggableId={preference.eventId}
                                            index={index}
                                        >
                                            {(provided) => (
                                                <div
                                                    ref={provided.innerRef}
                                                    {...provided.draggableProps}
                                                    {...provided.dragHandleProps}
                                                    className="preference-item"
                                                    style={{
                                                        ...provided
                                                            .draggableProps
                                                            .style,
                                                    }}
                                                >
                                                    <div
                                                        style={{
                                                            display: 'flex',
                                                            alignItems:
                                                                'center',
                                                            gap: 10,
                                                        }}
                                                    >
                                                        <i className="bi bi-grip-vertical"></i>
                                                        <h4
                                                            style={{
                                                                margin: 0,
                                                            }}
                                                        >
                                                            {event
                                                                ? displayName
                                                                : preference.eventId}
                                                        </h4>
                                                    </div>
                                                    <div className="arrows">
                                                        <button
                                                            onClick={() =>
                                                                moveToBackup(
                                                                    preference.eventId,
                                                                )
                                                            }
                                                            style={{
                                                                all: 'unset',
                                                            }}
                                                            title="Move to backups"
                                                        >
                                                            <i className="bi bi-chevron-down"></i>
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </Draggable>
                                    );
                                })}
                                {provided.placeholder}
                            </div>
                        )}
                    </Droppable>
                </DragDropContext>
            )}
            <h4 style={{ margin: '20px 0 10px 0' }}>Backup events</h4>
            {backups.length == 0 ? (
                <p>Press the down arrow on an event to move it here</p>
            ) : (
                backups.map((backup) => {
                    const event = events.find((e) => e.id === backup.eventId);
                    const displayName = `${event.name}${
                        event.shiftEventId ? ` (shift ${event.shift})` : ''
                    }`;

                    return (
                        <div className="preference-item">
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 10,
                                }}
                            >
                                <h4 style={{ margin: 0 }}>
                                    {event ? displayName : backup.eventId}
                                </h4>
                            </div>
                            {meetsEventRequirements(
                                event,
                                user?.allUserStatistics?.[auth.currentUser.uid],
                                prevEvents,
                                auth.currentUser.uid,
                                user?.statsConfig?.bannedEmails || [],
                            ) &&
                                event.totalSpots >
                                    event.participants?.length && (
                                    <div className="arrows">
                                        <button
                                            onClick={() =>
                                                moveToPreferences(
                                                    backup.eventId,
                                                )
                                            }
                                            style={{ all: 'unset' }}
                                            title="Move to preferences"
                                        >
                                            <i className="bi bi-chevron-up"></i>
                                        </button>
                                    </div>
                                )}
                        </div>
                    );
                })
            )}
        </Modal>
    );
}
