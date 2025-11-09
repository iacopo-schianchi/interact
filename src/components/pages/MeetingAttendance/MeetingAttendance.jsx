import { useState, useEffect } from 'react';
import { useUser } from '../../../context/UserContext';
import { auth } from '../../../firebase';
import './MeetingAttendance.css';
import Autocomplete from '../../reusable/Autocomplete/Autocomplete';
import { useModal } from '../../../context/ModalContext';
import ConfirmationModal from '../../reusable/ConfirmationModal.jsx/ConfirmationModal';
import { useMeeting } from '../../../context/MeetingContext';
import Button from '../../reusable/Button/Button';
import { saveMeetingAttendance } from '../../../requests/meetingRequests';
import { useToast } from '../../../context/ToastContext';

export default function MeetingAttendance() {
    const { pushToast } = useToast();
    const { user } = useUser();
    const { meetings } = useMeeting();

    let currentMeeting = null;
    if (meetings) {
        for (const meeting of meetings) {
            if (
                !meeting.ended &&
                meeting.date < (currentMeeting?.date ?? Infinity) &&
                meeting.date < Date.now()
            ) {
                currentMeeting = meeting;
            }
        }
    }

    const { openModal, closeModal } = useModal();
    const [present, setPresent] = useState([]);

    useEffect(() => {
        if (!currentMeeting) return;
        localStorage.setItem(
            `meetingAttendance_${currentMeeting?.id}`,
            JSON.stringify(present)
        );
    }, [present]);

    useEffect(() => {
        if (!currentMeeting) return;

        const saved = localStorage.getItem(
            `meetingAttendance_${currentMeeting?.id}`
        );

        if (saved && JSON.parse(saved)?.length > 0) {
            setPresent(JSON.parse(saved));
            return;
        }

        setPresent(currentMeeting.attendance ?? []);
    }, [currentMeeting]);

    const userOptions = user?.allUserStatistics
        ? Object.entries(user.allUserStatistics)
              .map(([uid, info]) => ({
                  uid,
                  content: (
                      <div>
                          <strong>{info.name}</strong>
                          <p className="small">{info.email}</p>
                      </div>
                  ),
                  searchTerms: [
                      info?.name?.toLowerCase(),
                      info?.email?.toLowerCase(),
                  ],
              }))
              .filter(
                  (member) =>
                      member.uid !== auth.currentUser.uid &&
                      !present?.includes(member.uid)
              )
        : [];

    function addMember({ uid }) {
        setPresent((prev) => [uid, ...prev]);
    }

    function removeMember(uid) {
        setPresent((prev) => prev.filter((id) => id !== uid));
    }

    function confirmRemove(uid) {
        openModal(
            <ConfirmationModal
                message="Are you sure?"
                bodyText={`${
                    user?.allUserStatistics[uid]?.name ?? 'They'
                } will not be able to sign up for events.`}
                confirmText="Remove"
                onConfirm={() => {
                    removeMember(uid);
                    closeModal();
                }}
            />
        );
    }

    async function saveAttendance() {
        const { success } = await saveMeetingAttendance(
            currentMeeting.id,
            present
        );
        if (success) {
            pushToast({
                title: 'Saved attendance',
                body: 'Meeting attendance has been successfully saved',
                cancelMs: 4000,
                bsIcon: 'check-circle-fill',
            });
        } else {
            pushToast({
                title: 'Error saving attendance',
                body: 'Please try again',
                cancelMs: 4000,
                bsIcon: 'exclamation-circle-fill',
            });
        }
    }

    if (currentMeeting == null || currentMeeting?.ended) {
        return (
            <div className="page">
                <h1>No meeting in progress</h1>
                <p style={{ marginTop: 10 }}>
                    You can only take attendance once a meeting has started
                </p>
            </div>
        );
    }

    return (
        <div className="meeting-attendance page">
            <h1>Meeting Attendance</h1>
            <Autocomplete
                options={userOptions}
                placeholder="Search your name or email"
                bsIcon="search"
                onSelect={addMember}
            />
            <div className="member-container">
                {present?.map((uid) => (
                    <div className="member-card" key={uid}>
                        <p>
                            {user?.allUserStatistics[uid]?.name ?? 'Loading...'}
                        </p>
                        <button onClick={() => confirmRemove(uid)}>
                            <i className="bi bi-x"></i>
                        </button>
                    </div>
                ))}
            </div>
            <Button
                text="Save attendance"
                bsIcon="floppy"
                type="dark"
                onClick={saveAttendance}
                customStyles={{ width: 'fit-content' }}
            />
        </div>
    );
}
