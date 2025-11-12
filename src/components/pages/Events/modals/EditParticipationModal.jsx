import { useState } from 'react';
import Modal from '../../../reusable/Modal/Modal';
import './EditParticipationModal.css';
import { useUser } from '../../../../context/UserContext';
import '../../../reusable/Modal/Modal.css';
import { getUserRole } from '../../../../utils/helpers';
import Autocomplete from '../../../reusable/Autocomplete/Autocomplete';
import Button from '../../../reusable/Button/Button';
import { updateParticipation } from '../../../../requests/meetingRequests';
import { auth } from '../../../../firebase';

export default function EditParticipationModal({
    meetingId,
    event,
    onClose,
    onUpdatedParticipants,
    shifts = [],
}) {
    const [participants, setParticipants] = useState(event?.participants ?? []);
    const [backups, setBackups] = useState(event?.backups ?? []);
    const { user } = useUser();

    const members = user?.allUserStatistics
        ? Object.entries(user.allUserStatistics).map(
              ([uid, { name, email }]) => ({
                  uid,
                  name,
                  email,
                  content: (
                      <div>
                          <strong>{name}</strong>
                          <p className="small">{email}</p>
                      </div>
                  ),
                  searchTerms: [name.toLowerCase(), email.toLowerCase()],
              })
          )
        : [];

    function addBackup(member) {
        if (backups.find((p) => p.id === member.uid)) return;
        if (participants.find((b) => b.id === member.uid))
            remove(member.uid, setParticipants);

        const isOfficer =
            getUserRole(user.roles, member.uid).role === 'officer';
        setBackups((prev) => [
            ...prev,
            {
                id: member.uid,
                email: member.email,
                name: member.name,
                officer: isOfficer,
            },
        ]);
    }

    function addParticipant(member) {
        if (participants.length >= event.totalSpots) return;
        if (participants.find((p) => p.id === member.uid)) return;
        if (backups.find((b) => b.id === member.uid))
            remove(member.uid, setBackups);

        const isOfficer =
            getUserRole(user.roles, member.uid).role === 'officer';
        setParticipants((prev) => [
            ...prev,
            {
                id: member.uid,
                email: member.email,
                name: member.name,
                officer: isOfficer,
                substitutingFor: null,
            },
        ]);
    }

    function remove(id, stateFunction) {
        stateFunction((prev) => prev.filter((p) => p.id !== id));
    }

    async function saveParticipation() {
        const participantsArray = participants.map((p) => p.id);
        const backupsArray = backups.map((b) => b.id);
        await updateParticipation(
            meetingId,
            event.id,
            participantsArray,
            backupsArray
        );
        onUpdatedParticipants(participants, backups);
        onClose();
    }

    const saveButton = (
        <Button text="Save" type="accent" onClick={saveParticipation} />
    );

    const displayName = `${event.name}${
        event.shift ? ` (shift ${event.shift})` : ''
    }`;

    return (
        <Modal
            title={displayName}
            actions={saveButton}
            alwaysClose={false}
            onClose={onClose}
        >
            <div className="edit-participants-content">
                <h4>
                    Participants
                    <p>
                        ({participants.length} / {event.totalSpots})
                    </p>
                </h4>
                <div className="tag-container">
                    {participants.length == 0 ? (
                        <p className="small">No participants for this event</p>
                    ) : (
                        participants.map((p) => {
                            const memberName = members.find(
                                (m) => m.uid == p.id
                            )?.name;
                            const isOfficer =
                                getUserRole(user.roles, p.id).role ===
                                'officer';

                            return (
                                <div
                                    className={`user-tag ${
                                        isOfficer ? 'officer' : ''
                                    }`}
                                >
                                    <p className="small">
                                        {memberName}
                                        {isOfficer ? ' (OIC)' : ''}
                                    </p>
                                    <button
                                        className="close-button"
                                        onClick={() =>
                                            remove(p.id, setParticipants)
                                        }
                                    >
                                        <i className="bi bi-x"></i>
                                    </button>
                                </div>
                            );
                        })
                    )}
                </div>
                <Autocomplete
                    options={members}
                    onSelect={addParticipant}
                    placeholder="Search members..."
                    bsIcon="search"
                />
                <h4>
                    Backups
                    <p>({backups.length})</p>
                </h4>
                <div className="tag-container">
                    {backups.length == 0 ? (
                        <p className="small">No backups for this event</p>
                    ) : (
                        backups.map((b) => {
                            const memberName = members.find(
                                (m) => m.uid == b.id
                            )?.name;
                            const isOfficer =
                                getUserRole(user.roles, b.id).role ===
                                'officer';

                            return (
                                <div
                                    className={`user-tag ${
                                        isOfficer ? 'officer' : ''
                                    }`}
                                >
                                    <p className="small">
                                        {memberName}
                                        {isOfficer ? ' (OIC)' : ''}
                                    </p>
                                    <button
                                        className="close-button"
                                        onClick={() => remove(b.id, setBackups)}
                                    >
                                        <i className="bi bi-x"></i>
                                    </button>
                                </div>
                            );
                        })
                    )}
                </div>
                <Autocomplete
                    options={members}
                    onSelect={addBackup}
                    placeholder="Search members..."
                    bsIcon="search"
                />
            </div>
        </Modal>
    );
}
