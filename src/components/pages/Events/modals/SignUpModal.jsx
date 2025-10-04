import { useState } from 'react';
import { useMeeting } from '../../../../context/MeetingContext';
import { useModal } from '../../../../context/ModalContext';
import { useUser } from '../../../../context/UserContext';
import Button from '../../../reusable/Button/Button';
import Modal from '../../../reusable/Modal/Modal';
import './SignUpModal.css';
import OptionSelector from '../../../reusable/OptionSelector/OptionSelector';
import { signUpForEvent } from '../../../../requests/userRequests';
import { auth } from '../../../../firebase';

export default function SignUpModal({ event }) {
    const { setUser } = useUser();
    const { meetings } = useMeeting();
    const { closeModal } = useModal();
    const [subId, setSubId] = useState(
        event.cancelled.length == 1 ? event.cancelled[0].id : null
    );

    async function handleSignUp() {
        let usedSubId = subId;

        if (usedSubId == null) {
            let earliestCancelled = null;
            event.cancelled.forEach((cancelledUser) => {
                if (
                    !earliestCancelled ||
                    cancelledUser.cancelledDate < earliestCancelled
                ) {
                    earliestCancelled = cancelledUser.cancelledDate;
                    usedSubId = cancelledUser.id;
                }
            });
        }

        const backups = event.backups.map((b) => b.email);
        const officers = event.participants
            .filter((p) => p.officer)
            .map((o) => o.email);

        // TODO: use real sponsor email.
        // TODO: always send to P/VP
        const recipients = encodeURIComponent(
            [...backups, ...officers, 'kogut@wps.k12.va.us'].join(';')
        );
        const subject = `Open spot for ${event.name}`;
        const body = `Dear officers and backups,
    
I am not able to make it to ${event.name}.
    
Click this link to sign up: [TODO: add link]`;

        const mailtoLink = `https://mail.google.com/mail/u/0/?fs=1&tf=cm&to=${recipients}&su=${encodeURIComponent(
            subject
        )}&body=${encodeURIComponent(body)}`;

        window.open(mailtoLink, '_blank');
        const meetingId = meetings[0].id;

        const { success } = await signUpForEvent(
            meetingId,
            event.id,
            auth.currentUser.uid,
            usedSubId
        );

        if (!success) return;

        // update user to set event to cancelled
        setUser((prev) => ({
            ...prev,
            meetings: {
                ...prev.meetings,
                [meetingId]: {
                    ...prev.meetings[meetingId],
                    events: {
                        ...prev.meetings[meetingId].events,
                        [event.id]: {
                            backup: false,
                            cancelled: false,
                            substituingFor: subId,
                        },
                    },
                },
            },
        }));

        closeModal();
    }

    const sendButton = (
        <Button text="Sign up" type="accent" onClick={handleSignUp} />
    );

    return (
        <Modal
            title="Who are you replacing?"
            onClose={closeModal}
            actions={sendButton}
        >
            {event.cancelled.length > 1 ? (
                <div>
                    <p>
                        That member will be excused from the negative event.
                        Clicking "Sign up" will sign you up and send you to a
                        new page with a ready-to-send email.
                    </p>
                    <OptionSelector
                        options={[
                            ...event.cancelled.map((cancelled) => ({
                                id: cancelled.id,
                                children: (
                                    <p>
                                        {cancelled.name} ({cancelled.email})
                                    </p>
                                ),
                            })),
                            { id: null, children: <p>Nobody</p> },
                        ]}
                        selectedId={subId}
                        setSelectedId={setSubId}
                    />
                </div>
            ) : (
                <p>
                    Click "Sign up" to sign up for the event and send an email
                    to officers and backups
                </p>
            )}
        </Modal>
    );
}
