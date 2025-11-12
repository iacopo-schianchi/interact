import './ShiftParticipantsModal.css';
import { useState } from 'react';
import Button from '../../../reusable/Button/Button';
import Modal from '../../../reusable/Modal/Modal';
import EditParticipationModal from './EditParticipationModal';
import { updateParticipation } from '../../../../requests/meetingRequests';
import { useModal } from '../../../../context/ModalContext';

export default function ShiftParticipantsModal({
    event,
    shifts = [],
    meetingId,
}) {
    const { closeModal } = useModal();
    const [addingParticipantShift, setAddingParticipantShift] = useState(null);

    async function onUpdatedParticipants(participants, backups) {
        const participantsArray = participants.map((p) => p.id);
        const backupsArray = backups.map((b) => b.id);
        await updateParticipation(
            meetingId,
            addingParticipantShift.id,
            participantsArray,
            backupsArray
        );
        closeModal();
    }

    if (addingParticipantShift) {
        return (
            <EditParticipationModal
                meetingId={meetingId}
                event={addingParticipantShift}
                onClose={() => setAddingParticipantShift(null)}
                onUpdatedParticipants={onUpdatedParticipants}
            />
        );
    }

    return (
        <Modal title={`Participants for ${event.name}`}>
            <p>Select a shift</p>
            <div className="shift-button-container">
                {shifts
                    .sort((a, b) => a.shift - b.shift)
                    .map((shift) => (
                        <Button
                            text={`Shift ${shift.shift}`}
                            onClick={() => setAddingParticipantShift(shift)}
                        />
                    ))}
            </div>
        </Modal>
    );
}
