import { useState } from 'react';
import './AddStatsModal.css';
import Modal from '../../reusable/Modal/Modal';
import Button from '../../reusable/Button/Button';

export default function AddStatsModal({
    onDone,
    lastEvents = 1,
    lastVolunteerMinutes = 120,
}) {
    const [addedEvents, setAddedEvents] = useState(lastEvents.toString());
    const [tempHrs, setTempHrs] = useState(
        Math.floor(lastVolunteerMinutes / 60).toString(),
    );
    const [tempMins, setTempMins] = useState(
        (lastVolunteerMinutes % 60).toString(),
    );

    const parsedEvents = Number(addedEvents);
    const totalMins = Number(tempHrs) * 60 + Number(tempMins);

    const isInvalid =
        addedEvents === '' ||
        tempHrs === '' ||
        tempMins === '' ||
        isNaN(parsedEvents) ||
        isNaN(totalMins);

    function handleDone() {
        if (isInvalid) return;
        onDone({
            events: parsedEvents,
            volunteerMinutes: totalMins,
        });
    }

    return (
        <Modal
            title="Add Statistics"
            actions={
                <Button
                    type="accent"
                    text="Add"
                    onClick={handleDone}
                    disabled={isInvalid}
                />
            }
        >
            <div className="add-stats-content">
                <div className="form-group">
                    <label htmlFor="addedEvents">Events</label>
                    <input
                        className="user-input"
                        type="number"
                        id="addedEvents"
                        value={addedEvents}
                        onWheel={(e) => e.target.blur()}
                        onChange={(e) => setAddedEvents(e.target.value)}
                    />
                </div>

                <div className="form-group">
                    <label>Hours & Minutes</label>
                    <div className="hours-container">
                        <input
                            className="user-input"
                            type="number"
                            id="tempHrs"
                            value={tempHrs}
                            onWheel={(e) => e.target.blur()}
                            onChange={(e) => setTempHrs(e.target.value)}
                        />
                        <p>h</p>
                        <input
                            className="user-input"
                            type="number"
                            id="tempMins"
                            value={tempMins}
                            onWheel={(e) => e.target.blur()}
                            onChange={(e) => setTempMins(e.target.value)}
                        />
                        <p>m</p>
                    </div>
                </div>
            </div>
        </Modal>
    );
}
