import { useEffect, useState } from 'react';
import './OfficerEventPictures.css';
import {
    fetchMeetings,
    fetchEvents,
    fetchUserImages,
    deleteUserImagesAndCleanup,
} from '../../../requests/imageRequests';
import { useMeeting } from '../../../context/MeetingContext';
import { useUser } from '../../../context/UserContext';
import Button from '../../reusable/Button/Button';
import { useModal } from '../../../context/ModalContext';
import ConfirmationModal from '../../reusable/ConfirmationModal.jsx/ConfirmationModal';
import JSZip, { folder } from 'jszip';
import { saveAs } from 'file-saver';
import { auth } from '../../../firebase';
import Spinner from '../../reusable/Spinner/Spinner';
import { useToast } from '../../../context/ToastContext';

export default function OfficerEventPictures() {
    const { meetings: meetingsInfo } = useMeeting();
    const {
        user: { allUserStatistics },
    } = useUser();
    const { openModal, closeModal } = useModal();
    const { pushToast } = useToast();
    const [meetings, setMeetings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [downloadingImages, setDownloadingImages] = useState(false);

    useEffect(() => {
        const loadMeetings = async () => {
            const authToken = await auth.currentUser.getIdToken(true);
            try {
                const meetingIds = await fetchMeetings(authToken);
                setMeetings(
                    meetingIds.map((id) => ({
                        id,
                        open: false,
                        events: [],
                        loadingEvents: false,
                    }))
                );
            } catch (err) {
                pushToast({
                    title: 'Error loading meetings',
                    body: 'There was an error loading the meetings',
                    cancelMs: 4000,
                    bsIcon: 'exclamation-circle-fill',
                });
            } finally {
                setLoading(false);
            }
        };
        loadMeetings();
    }, []);

    const toggleMeeting = async (meetingId) => {
        setMeetings((prev) =>
            prev.map((m) => (m.id === meetingId ? { ...m, open: !m.open } : m))
        );

        const meeting = meetings.find((m) => m.id === meetingId);
        if (!meeting || meeting.events.length > 0) return; // already fetched

        setMeetings((prev) =>
            prev.map((m) =>
                m.id === meetingId ? { ...m, loadingEvents: true } : m
            )
        );

        try {
            const authToken = await auth.currentUser.getIdToken(true);
            const events = await fetchEvents(meetingId, authToken);
            setMeetings((prev) =>
                prev.map((m) =>
                    m.id === meetingId
                        ? {
                              ...m,
                              events: events.map((eId) => ({
                                  id: eId,
                                  open: false,
                                  users: [],
                                  loadingUsers: false,
                              })),
                              loadingEvents: false,
                          }
                        : m
                )
            );
        } catch (err) {
            console.error(err);
        }
    };

    const toggleEvent = async (meetingId, eventId) => {
        setMeetings((prev) =>
            prev.map((m) =>
                m.id === meetingId
                    ? {
                          ...m,
                          events: m.events.map((e) =>
                              e.id === eventId ? { ...e, open: !e.open } : e
                          ),
                      }
                    : m
            )
        );

        const meeting = meetings.find((m) => m.id === meetingId);
        const event = meeting?.events.find((e) => e.id === eventId);
        if (!event || event.users.length > 0) return; // already fetched

        setMeetings((prev) =>
            prev.map((m) =>
                m.id === meetingId
                    ? {
                          ...m,
                          events: m.events.map((e) =>
                              e.id === eventId
                                  ? { ...e, loadingUsers: true }
                                  : e
                          ),
                      }
                    : m
            )
        );

        try {
            const authToken = await auth.currentUser.getIdToken(true);
            const users = await fetchUserImages(meetingId, eventId, authToken);
            setMeetings((prev) =>
                prev.map((m) =>
                    m.id === meetingId
                        ? {
                              ...m,
                              events: m.events.map((e) =>
                                  e.id === eventId
                                      ? { ...e, users, loadingUsers: false }
                                      : e
                              ),
                          }
                        : m
                )
            );
        } catch (err) {
            pushToast({
                title: 'Error loading pictures',
                body: 'There was an error loading the pictures',
                cancelMs: 4000,
                bsIcon: 'exclamation-circle-fill',
            });
        }
    };

    const downloadImagesAsZip = async (base64Images, folderName = 'images') => {
        const zip = new JSZip();

        base64Images.forEach((base64, index) => {
            const fileName = `image_${index + 1}.jpg`;

            zip.file(fileName, base64, { base64: true });
        });

        const content = await zip.generateAsync({ type: 'blob' });

        saveAs(content, `${folderName}.zip`);
    };

    function updateMeetingsAfterDeletion(meetings, meetingId, eventId, userId) {
        const newMeetings = meetings
            .map((meeting) => {
                if (meeting.id !== meetingId) return meeting;

                const updatedEvents = meeting.events
                    .map((event) => {
                        if (event.id !== eventId) return event;

                        const updatedUsers = event.users.filter(
                            (user) => user.userId !== userId
                        );

                        if (updatedUsers.length === 0) return null;

                        return { ...event, users: updatedUsers };
                    })
                    .filter(Boolean);

                if (updatedEvents.length === 0) return null;

                return { ...meeting, events: updatedEvents };
            })
            .filter(Boolean);

        return newMeetings;
    }

    const onDownload = async (
        meetingId,
        eventId,
        userId,
        images,
        userName,
        eventName
    ) => {
        closeModal();
        setDownloadingImages(true);

        // download locally
        try {
            await downloadImagesAsZip(
                images,
                `${eventName.toLowerCase()} ${userName.toLowerCase()}`
            );
        } catch (err) {
            pushToast({
                title: 'Error downloading pictures',
                body: 'There was an error downloading the pictures',
                cancelMs: 4000,
                bsIcon: 'exclamation-circle-fill',
            });
            setDownloadingImages(false);
            return;
        }

        const authToken = await auth.currentUser.getIdToken(true);
        try {
            await deleteUserImagesAndCleanup(
                meetingId,
                eventId,
                userId,
                authToken
            );

            setMeetings((prevMeetings) =>
                updateMeetingsAfterDeletion(
                    prevMeetings,
                    meetingId,
                    eventId,
                    userId
                )
            );

            pushToast({
                title: 'Downloaded pictures',
                body: `The images of ${eventName} by ${userName} have been downloaded on your device`,
                cancelMs: 4000,
                bsIcon: 'check-circle-fill',
            });
        } catch (e) {
            console.error(e);
            pushToast({
                title: 'Error deleting pictures',
                body: 'There was an error deleting the pictures',
                cancelMs: 4000,
                bsIcon: 'exclamation-circle-fill',
            });
        } finally {
            setDownloadingImages(false);
        }
    };

    const confirmDownload = (meetingId, eventId, userId) => {
        const meeting = meetings.find((m) => m.id == meetingId);
        const event = meeting.events.find((e) => e.id == eventId);
        const eventName = meetingsInfo
            .find((m) => m.id == meetingId)
            ?.events?.find((e) => e.id == eventId)?.name;
        const userName = allUserStatistics?.[userId]?.name;
        const images = event.users.find((u) => u.userId == userId).images;
        openModal(
            <ConfirmationModal
                message="Are you sure?"
                bodyText="If you download these pictures locally, they will be deleted on the Interact database. Make sure you store these in a safe place."
                confirmText="Download and delete"
                onConfirm={() =>
                    onDownload(
                        meetingId,
                        eventId,
                        userId,
                        images,
                        userName,
                        eventName
                    )
                }
            />
        );
    };

    if (loading) return <Spinner text="Loading meetings..." />;
    if (downloadingImages) return <Spinner text="Downloading images" />;

    return (
        <div className="officer-event-pictures page">
            {meetings.length === 0 && <p>No images found.</p>}

            {meetings.map((meeting) => (
                <div key={meeting.id} className="meeting">
                    <div className="collapsible-container">
                        <button
                            className="collapsible"
                            onClick={() => toggleMeeting(meeting.id)}
                        >
                            <i
                                className={`bi bi-chevron-${
                                    meeting.open ? 'down' : 'right'
                                }`}
                            ></i>
                        </button>
                        <h2>
                            {meetingsInfo
                                ?.find((m) => m.id == meeting.id)
                                ?.date?.toLocaleString('en-US', {
                                    month: 'long',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                })}
                        </h2>
                    </div>

                    {meeting.open && (
                        <div className="meeting-content">
                            {meeting.loadingEvents ? (
                                <p>Loading events...</p>
                            ) : meeting.events.length === 0 ? (
                                <p>No events found.</p>
                            ) : (
                                meeting.events.map((event) => {
                                    const eventInfo = meetingsInfo
                                        .find((m) => m.id == meeting.id)
                                        ?.events?.find((e) => e.id == event.id);

                                    return (
                                        <div key={event.id} className="event">
                                            <div className="collapsible-container">
                                                <button
                                                    className="collapsible"
                                                    onClick={() =>
                                                        toggleEvent(
                                                            meeting.id,
                                                            event.id
                                                        )
                                                    }
                                                >
                                                    <i
                                                        className={`bi bi-chevron-${
                                                            event.open
                                                                ? 'down'
                                                                : 'right'
                                                        }`}
                                                    ></i>
                                                </button>
                                                <h3>
                                                    {eventInfo?.name}
                                                    {eventInfo.shift
                                                        ? ` (shift ${eventInfo?.shift})`
                                                        : ''}
                                                </h3>
                                            </div>

                                            {event.open && (
                                                <div className="event-content">
                                                    {event.loadingUsers ? (
                                                        <p>Loading images...</p>
                                                    ) : event.users.length ===
                                                      0 ? (
                                                        <p>
                                                            No user images
                                                            found.
                                                        </p>
                                                    ) : (
                                                        event.users.map(
                                                            (user) => (
                                                                <div
                                                                    key={
                                                                        user.userId
                                                                    }
                                                                    className="user-section"
                                                                >
                                                                    <div className="user-name-container">
                                                                        <h4>
                                                                            Uploaded
                                                                            by{' '}
                                                                            {
                                                                                allUserStatistics?.[
                                                                                    user
                                                                                        .userId
                                                                                ]
                                                                                    ?.name
                                                                            }
                                                                        </h4>
                                                                        <Button
                                                                            text="Download"
                                                                            bsIcon="download"
                                                                            type="accent"
                                                                            onClick={() =>
                                                                                confirmDownload(
                                                                                    meeting.id,
                                                                                    event.id,
                                                                                    user.userId
                                                                                )
                                                                            }
                                                                        />
                                                                    </div>
                                                                    <div className="image-grid">
                                                                        {user.images.map(
                                                                            (
                                                                                img,
                                                                                i
                                                                            ) => (
                                                                                <img
                                                                                    key={
                                                                                        i
                                                                                    }
                                                                                    src={`data:image/jpeg;base64,${img}`}
                                                                                    alt={`User ${user.userId} img ${i}`}
                                                                                />
                                                                            )
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            )
                                                        )
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}
