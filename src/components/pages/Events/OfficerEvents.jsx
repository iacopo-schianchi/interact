import { useMeeting } from '../../../context/MeetingContext';
import { useModal } from '../../../context/ModalContext';
import { useUser } from '../../../context/UserContext';
import { auth } from '../../../firebase';
import {
    createMeeting,
    deleteMeeting,
    editMeetingDate,
    endMeeting,
    getEventPreferences,
} from '../../../requests/meetingRequests';
import { removeOfficer, signUpForEvent } from '../../../requests/userRequests';
import Button from '../../reusable/Button/Button';
import DateSelector from '../../reusable/DateSelector/DateSelector';
import EventCard from './EventCard';
import { v4 as uuidv4 } from 'uuid';
import './Events.css';
import AddEventModal from './modals/AddEventModal';
import { assignEvents } from '../../../utils/helpers';
import ConfirmationModal from '../../reusable/ConfirmationModal.jsx/ConfirmationModal';
import AssignmentScreen from '../EventAssignment/AssignmentScreen';
import { useEffect, useState } from 'react';
import QRScanner from './QRScanner';
import EndMeetingModal from './modals/EndMeetingModal';
import Spinner from '../../reusable/Spinner/Spinner';
import { useToast } from '../../../context/ToastContext';
import ShiftParticipantsModal from './modals/ShiftParticipantsModal';
import getPriorityUsers from '../../../utils/userHelpers';

export default function OfficerEvents() {
    const { meetings, loading: loadingMeeting, error } = useMeeting();
    const { user, loading: loadingUser } = useUser();
    const [meetingAssignment, setMeetingAssignment] = useState(null);
    const [scanning, setScanning] = useState(null); // contains scanning meeting info

    useEffect(() => {
        document.body.style.backgroundColor = scanning
            ? 'black'
            : 'var(--bg-color)';

        return () => {
            document.body.style.backgroundColor = 'var(--bg-color)';
        };
    }, [scanning]);

    if (loadingUser || loadingMeeting)
        return <Spinner text="Loading events..." />;
    if (error) return <p>An error occurred. Please reload and try again.</p>;
    if (!user) return <p>User not found</p>;
    if (!meetings) return <p>No meetings found</p>;

    if (meetingAssignment)
        return (
            <AssignmentScreen
                meeting={meetingAssignment}
                onBack={() => setMeetingAssignment(null)}
            />
        );

    if (scanning?.meeting) {
        return (
            <QRScanner
                events={scanning.meeting.events}
                prevEvents={scanning.lastMeeting?.events}
                meetingId={scanning.meeting.id}
                onClose={() => setScanning(null)}
            />
        );
    }

    let lastEndedMeeting = null;
    for (const meeting of meetings) {
        if (meeting.ended && meeting.date > (lastEndedMeeting?.date ?? 0)) {
            lastEndedMeeting = meeting;
        }
    }

    return (
        <div className="page officer-events">
            <h1>Meetings</h1>
            <p>
                Add events to the meetings where you would like them to be
                visible.
            </p>
            {meetings?.map(
                (meeting, i) =>
                    meeting.events && (
                        <Meeting
                            meeting={meeting}
                            lastMeeting={i === 0 ? null : meetings[i - 1]}
                            showAssignment={() => setMeetingAssignment(meeting)}
                            setScanning={setScanning}
                            isLastEnded={
                                (lastEndedMeeting?.id ?? meeting.id) ==
                                meeting.id
                            }
                            key={meeting.id}
                        />
                    ),
            )}
            <CreateMeeting />
        </div>
    );
}

function Meeting({
    meeting,
    lastMeeting,
    showAssignment,
    setScanning,
    isLastEnded,
}) {
    const lastMeetingDate = lastMeeting?.date;
    const { openModal, closeModal } = useModal();
    const { user, refetch: refetchUser } = useUser();
    const { pushToast } = useToast();
    const [closed, setClosed] = useState(!isLastEnded);

    const meetingString = meeting.date.toLocaleString('en-US', {
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });

    async function attend(event) {
        // add event to officer events list
        await signUpForEvent(meeting.id, event.id, auth.currentUser.uid, null);
    }

    async function cancel(event) {
        // removes in db
        await removeOfficer(meeting.id, event.id, auth.currentUser.uid);
    }

    function addEvent() {
        openModal(
            <AddEventModal
                meeting={meeting}
                lastMeetingEvents={lastMeeting?.events}
            />,
        );
    }

    function editEvent(event) {
        openModal(
            <AddEventModal
                meeting={meeting}
                event={event}
                lastMeetingEvents={lastMeeting?.events}
            />,
        );
    }

    async function onDeleteMeeting() {
        closeModal();
        const { success, message } = await deleteMeeting(meeting.id);
        if (!success)
            pushToast({
                title: 'Unable to delete meeting',
                body: message,
                cancelMs: 4000,
                bsIcon: 'exclamation-circle-fill',
            });
    }

    function confirmMeetingDeletion() {
        openModal(
            <ConfirmationModal
                bodyText="You will delete the meeting and all its events. This action cannot be undone"
                onCancel={closeModal}
                onConfirm={onDeleteMeeting}
            />,
        );
    }

    function changeMeetingDate() {
        openModal(
            <DateSelector
                title="Choose a new date"
                defaultDate={new Date(meeting.date)}
                minDate={lastMeetingDate ? new Date(lastMeetingDate) : null}
                onSelected={async (newDate) => {
                    const { success, message } = await editMeetingDate(
                        meeting.id,
                        newDate,
                    );

                    if (!success) {
                        pushToast({
                            title: 'Unable to change date',
                            body: message,
                            cancelMs: 4000,
                            bsIcon: 'exclamation-circle-fill',
                        });
                    }
                }}
            />,
        );
    }

    async function confirmEndMeeting(eventAssignments) {
        const { success, message, code } = await endMeeting(
            meeting.id,
            eventAssignments,
        );

        if (!success && code === 'no_longer_exists') {
            console.error(message);
            return;
        }
    }

    async function onEndMeeting() {
        const newMeeting = { ...meeting };

        const [newEvents, freshUser] = await Promise.all([
            getEventPreferences(meeting.id, meeting.events),
            refetchUser(),
        ]);

        if (!newEvents || newEvents.success == false) {
            pushToast({
                title: 'Unable to assign events',
                body: 'An error occurred while getting the latest member preferences',
                cancelMs: 4000,
                bsIcon: 'exclamation-circle-fill',
            });
            return;
        }
        newMeeting.events = newEvents;

        const eventPreferences = newMeeting.events.map((event) => ({
            eventId: event.id,
            totalSpots: event.totalSpots - (event.participants.length ?? 0),
            preferences: event.preferences,
        }));

        const stats = freshUser?.allUserStatistics;
        if (!stats) {
            pushToast({
                title: 'Unable to assign events',
                body: "An error occurred while getting members' statistics. Please try refreshing the page.",
                cancelMs: 4000,
                bsIcon: 'exclamation-circle-fill',
            });
            return;
        }

        const eventAssignments = assignEvents(
            eventPreferences,
            newMeeting.id,
            newMeeting.shiftEvents,
            newMeeting.events,
            getPriorityUsers(stats),
        );

        openModal(
            <EndMeetingModal
                assignment={eventAssignments}
                onSend={() => confirmEndMeeting(eventAssignments)}
                events={newMeeting.events}
            />,
        );
    }

    const notInProgressButtons = (
        <>
            <Button
                text="Change date"
                bsIcon="calendar"
                type="outline"
                onClick={changeMeetingDate}
            />
            <Button
                text="Delete meeting"
                bsIcon="trash"
                type="accent"
                onClick={confirmMeetingDeletion}
            />
        </>
    );

    const inProgressButtons = (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Button text="End meeting" type="dark" onClick={onEndMeeting} />
                <p>Meeting in progress...</p>
            </div>
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    flexWrap: 'wrap',
                }}
            >
                <Button
                    text="Hypothetical assignment"
                    customStyles={{ width: 'fit-content' }}
                    onClick={showAssignment}
                />
                <Button
                    text="Scan QR code"
                    bsIcon="qr-code-scan"
                    customStyles={{ width: 'fit-content' }}
                    onClick={() => setScanning({ meeting, lastMeeting })}
                />
            </div>
        </div>
    );

    let renderedButtons =
        meeting.date <= new Date() && !meeting.ended
            ? inProgressButtons
            : notInProgressButtons;

    if (meeting.date < new Date() && meeting.ended) renderedButtons = <></>;

    if (closed)
        return (
            <div className="meeting-container">
                <h3 style={{ display: 'flex' }}>
                    <button
                        style={{
                            padding: 10,
                            backgroundColor: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                        }}
                        onClick={() => setClosed(false)}
                    >
                        <i className="bi bi-chevron-right"></i>
                    </button>
                    {meetingString}
                </h3>
                <hr />
            </div>
        );

    return (
        <div className="meeting-container">
            <h3 style={{ display: 'flex' }}>
                <button
                    style={{
                        padding: 10,
                        backgroundColor: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                    }}
                    onClick={() => setClosed(true)}
                >
                    <i className="bi bi-chevron-down"></i>
                </button>
                {meetingString}
            </h3>
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    flexWrap: 'wrap',
                }}
            >
                {renderedButtons}
            </div>
            <div className="event-container">
                {meeting.events
                    .filter((event) => !event.shiftEventId || event.shift === 1)
                    .map((eventIn) => {
                        let lastShift = eventIn;

                        if (eventIn.shiftEventId) {
                            meeting.events
                                .filter(
                                    (event) =>
                                        event.shiftEventId ===
                                        eventIn.shiftEventId,
                                )
                                .forEach((e) => {
                                    if (e.shift > lastShift.shift)
                                        lastShift = e;
                                });
                        }

                        const event = eventIn.shiftEventId
                            ? {
                                  ...eventIn,
                                  name: meeting.shiftEvents[
                                      eventIn.shiftEventId
                                  ]?.name,
                                  endDate: lastShift.endDate,
                                  shiftCount: lastShift.shift,
                                  shifts: meeting.events.filter(
                                      (event) =>
                                          event.shiftEventId ===
                                          eventIn.shiftEventId,
                                  ),
                              }
                            : eventIn;

                        let attendButton = event.participants?.find(
                            (p) => p.id == auth.currentUser.uid,
                        ) ? (
                            <Button
                                text="Don't attend"
                                bsIcon="dash-circle"
                                type="dark"
                                onClick={() => cancel(event)}
                            />
                        ) : (
                            <Button
                                text="Attend"
                                bsIcon="circle"
                                type="outline"
                                onClick={() => attend(event)}
                            />
                        );

                        if (event.shiftEventId) {
                            attendButton = (
                                <Button
                                    text="Edit participants"
                                    bsIcon="pencil-square"
                                    type="dark"
                                    onClick={() =>
                                        openModal(
                                            <ShiftParticipantsModal
                                                event={event}
                                                shifts={event.shifts}
                                                meetingId={meeting.id}
                                            />,
                                        )
                                    }
                                />
                            );
                        }

                        return (
                            <EventCard
                                key={event.id}
                                event={event}
                                actions={
                                    <>
                                        {user.role === 'sponsor' ||
                                        (meeting.ended && !isLastEnded) ? (
                                            <></>
                                        ) : (
                                            attendButton
                                        )}
                                        {user.role === 'sponsor' ||
                                        !meeting.ended ||
                                        isLastEnded ? (
                                            <Button
                                                text="Edit"
                                                bsIcon="pencil-square"
                                                type="outline"
                                                onClick={() => editEvent(event)}
                                            />
                                        ) : (
                                            <></>
                                        )}
                                        {user.role === 'sponsor' &&
                                            event.shiftEventId &&
                                            attendButton}
                                    </>
                                }
                            />
                        );
                    })}
                <Button
                    text="Add event"
                    bsIcon="plus"
                    type="outline"
                    onClick={addEvent}
                    customStyles={{ width: 'fit-content' }}
                />
                <hr />
            </div>
        </div>
    );
}

function CreateMeeting() {
    const { meetings } = useMeeting();
    const { openModal } = useModal();
    const { pushToast } = useToast();

    function addMeeting() {
        const lastMeeting = meetings[meetings.length - 1]
            ? meetings[meetings.length - 1].date
            : new Date();
        const today = lastMeeting.getDay();

        let daysUntilTuesday = (2 - today + 7) % 7;
        if (daysUntilTuesday === 0) {
            daysUntilTuesday = 7;
        }

        const nextTuesday = new Date(lastMeeting);
        nextTuesday.setDate(lastMeeting.getDate() + daysUntilTuesday);
        nextTuesday.setHours(15, 15, 0, 0);
        openModal(
            <DateSelector
                title="Select a meeting date"
                onSelected={async (date) => {
                    const newUUID = uuidv4();
                    const { success, message } = await createMeeting(
                        date,
                        newUUID,
                    );

                    if (!success) {
                        pushToast({
                            title: 'Unable to create meeting',
                            body: message,
                            cancelMs: 4000,
                            bsIcon: 'exclamation-circle-fill',
                        });
                    }
                }}
                defaultDate={nextTuesday}
                minDate={lastMeeting}
            />,
        );
    }

    return (
        <Button
            onClick={addMeeting}
            type="dark"
            bsIcon="plus"
            text="Add meeting"
        />
    );
}
