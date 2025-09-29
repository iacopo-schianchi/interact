import { useState } from 'react';
import Modal from '../../../reusable/Modal/Modal';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import Button from '../../../reusable/Button/Button';
import { useModal } from '../../../../context/ModalContext';
import './ReorderEventModal.css';

export default function ReorderEventModal({
    preferences,
    setPreferences,
    events,
}) {
    const { closeModal } = useModal();
    const [localPrefs, setLocalPrefs] = useState(preferences.preferences);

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

    const movePreference = (fromIndex, toIndex) => {
        if (toIndex < 0 || toIndex >= localPrefs.length) return;

        const updatedPrefs = Array.from(localPrefs);
        const [moved] = updatedPrefs.splice(fromIndex, 1);
        updatedPrefs.splice(toIndex, 0, moved);

        const ranked = updatedPrefs.map((pref, idx) => ({
            ...pref,
            rank: idx + 1,
        }));

        setLocalPrefs(ranked);
    };

    const savePreferences = () => {
        setPreferences({ preferences: localPrefs });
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
                                    (e) => e.id === preference.eventId
                                );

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
                                                    ...provided.draggableProps
                                                        .style,
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: 10,
                                                    }}
                                                >
                                                    <i className="bi bi-grip-vertical"></i>
                                                    <h4 style={{ margin: 0 }}>
                                                        {event
                                                            ? event.name
                                                            : preference.eventId}
                                                    </h4>
                                                </div>
                                                <div className="arrows">
                                                    <button
                                                        onClick={() =>
                                                            movePreference(
                                                                index,
                                                                index - 1
                                                            )
                                                        }
                                                        style={{
                                                            all: 'unset',
                                                            display: `${
                                                                index === 0
                                                                    ? 'none'
                                                                    : 'block'
                                                            }`,
                                                        }}
                                                    >
                                                        <i className="bi bi-chevron-up"></i>
                                                    </button>
                                                    <button
                                                        onClick={() =>
                                                            movePreference(
                                                                index,
                                                                index + 1
                                                            )
                                                        }
                                                        style={{
                                                            all: 'unset',
                                                            display: `${
                                                                index ===
                                                                preferences
                                                                    .preferences
                                                                    .length -
                                                                    1
                                                                    ? 'none'
                                                                    : 'block'
                                                            }`,
                                                        }}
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
        </Modal>
    );
}
