import { useState, useEffect } from 'react';
import { useUser } from '../../../context/UserContext';
import { auth } from '../../../firebase';
import './MeetingAttendance.css';
import Autocomplete from '../../reusable/Autocomplete/Autocomplete';
import { useModal } from '../../../context/ModalContext';
import ConfirmationModal from '../../reusable/ConfirmationModal.jsx/ConfirmationModal';
import { useMeeting } from '../../../context/MeetingContext';
import Button from '../../reusable/Button/Button';
import {
    removeFromAttendance,
    saveMeetingAttendance,
} from '../../../requests/meetingRequests';
import { useToast } from '../../../context/ToastContext';

export default function MeetingAttendance() {
    const { pushToast } = useToast();
    const { user } = useUser();
    const { meetings, setMeetings } = useMeeting();

    let currentMeeting = null;
    if (meetings) {
        for (const meeting of meetings) {
            if (
                meeting.date > (currentMeeting?.date ?? 0) &&
                meeting.date < Date.now()
            ) {
                currentMeeting = meeting;
            }
        }
    }
    const { openModal, closeModal } = useModal();
    const [present, setPresent] = useState(currentMeeting?.attendance ?? []);
    const [meetingId, setMeetingId] = useState(null);

    useEffect(() => {
        if (currentMeeting && currentMeeting.id !== meetingId) {
            setMeetingId(currentMeeting.id);
            setPresent(currentMeeting.attendance ?? []);
        }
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

    function getLatestAttendance() {
        const lastSavedAttendance = currentMeeting.attendance ?? [];
        const localAttendance = present ?? [];

        return localAttendance.filter(
            (uid) => !lastSavedAttendance.includes(uid)
        );
    }

    async function removeMember(uid) {
        const { success, data } = await removeFromAttendance(
            currentMeeting.id,
            uid
        );
        const name = user?.allUserStatistics?.[uid]?.name;
        const displayName = name ? `${name} was` : 'They were';

        if (success) {
            setMeetings((prev) =>
                prev.map((m) =>
                    m.id == currentMeeting.id
                        ? { ...m, attendance: data.attendance }
                        : m
                )
            );
            setPresent(data.attendance);
            pushToast({
                title: `${displayName} removed`,
                body: `${
                    name ?? 'They'
                } will no longer be able to sign up for events`,
                cancelMs: 4000,
                bsIcon: 'check-circle-fill',
            });
        } else {
            pushToast({
                title: 'Error removing user',
                body: 'Please try again',
                cancelMs: 4000,
                bsIcon: 'exclamation-circle-fill',
            });
        }
    }

    function confirmRemove(uid) {
        openModal(
            <ConfirmationModal
                message="Are you sure?"
                bodyText={`${
                    user?.allUserStatistics[uid]?.name ?? 'They'
                } will not be able to sign up for events.`}
                confirmText="Remove"
                onConfirm={async () => {
                    await removeMember(uid);
                    closeModal();
                }}
            />
        );
    }

    async function saveAttendance() {
        const { success, data } = await saveMeetingAttendance(
            currentMeeting.id,
            getLatestAttendance()
        );

        if (success) {
            setMeetings((prev) =>
                prev.map((m) =>
                    m.id == currentMeeting.id
                        ? { ...m, attendance: data.attendance }
                        : m
                )
            );
            setPresent(data.attendance);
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

    async function downloadAttendance() {
        const csvRows = [['Name', 'Email']];
        present.forEach((uid) => {
            const userInfo = user?.allUserStatistics?.[uid];
            csvRows.push([userInfo?.name ?? '', userInfo?.email ?? '']);
        });

        const csvContent =
            'data:text/csv;charset=utf-8,' +
            csvRows.map((e) => e.join(',')).join('\n');

        let fileName =
            new Intl.DateTimeFormat('en-US', {
                month: '2-digit',
                day: '2-digit',
                year: '2-digit',
            }).format(currentMeeting.date) ?? 'meeting';
        fileName += '_attendance.csv';

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', fileName);
        document.body.appendChild(link);

        link.click();
    }

    if (currentMeeting == null) {
        return (
            <div className="page">
                <h1>No meeting in progress</h1>
                <p style={{ marginTop: 10 }}>
                    You can only take attendance once a meeting has started
                </p>
            </div>
        );
    }

    if (user?.statsConfig?.requireAttendance === false) {
        return (
            <div className="page">
                <h1>Attendance not required</h1>
                <p style={{ marginTop: 10 }}>
                    The attendance requirement has been disabled for this
                    meeting.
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
            <Button
                text="Download attendance"
                bsIcon="download"
                onClick={downloadAttendance}
                customStyles={{ width: 'fit-content' }}
            />
        </div>
    );
}
