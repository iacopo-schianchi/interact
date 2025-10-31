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
    const { meetings } = useMeeting();
    const { closeModal } = useModal();
    const [subId, setSubId] = useState(
        event.cancelled.length == 1 ? event.cancelled[0].id : null
    );
    const { user } = useUser();

    function getUser(uid) {
        return user?.allUserStatistics?.[uid];
    }

    const currentMeeting = meetings[meetings.length - 1];
    const displayName = `${event.name}${
        event.shiftEventId ? ` (shift ${event.shift})` : ''
    }`;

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

        const backups = event.backups.map((b) => getUser(b.id).email);
        const officers = event.participants
            .filter((p) => p.officer)
            .map((o) => getUser(o.id).email);

        const president = user?.roles?.president
            ? user?.allUserStatistics?.[user.roles.president]?.email
            : undefined;
        const vicePresident = user?.roles?.vicePresident
            ? user?.allUserStatistics?.[user.roles.vicePresident]?.email
            : undefined;

        let remainingSpots =
            event.totalSpots - (event?.participants?.length + 1);

        if (remainingSpots == 0) remainingSpots = 'no more';

        const recipients = encodeURIComponent(
            [
                ...backups,
                ...officers,
                president,
                vicePresident,
                user?.roles?.sponsorEmail ?? 'kogut@wps.k12.va.us',
            ].join(';')
        );
        const subject = `Signing up for ${displayName}`;
        const body = `Dear officers and backups,
    
${
    usedSubId
        ? `I am replacing ${getUser(usedSubId).name} for ${displayName}`
        : `I am signing up for ${displayName}`
}

There ${remainingSpots === 1 ? 'is' : 'are'} ${remainingSpots} remaining ${
            remainingSpots === 1 ? 'spot' : 'spots'
        }.`;

        const mailtoLink = `https://mail.google.com/mail/u/0/?fs=1&tf=cm&to=${recipients}&su=${encodeURIComponent(
            subject
        )}&body=${encodeURIComponent(body)}`;

        window.open(mailtoLink, '_blank');
        const meetingId = currentMeeting.id;

        const { success } = await signUpForEvent(
            meetingId,
            event.id,
            auth.currentUser.uid,
            usedSubId
        );

        if (!success) return;

        closeModal();
    }

    const sendButton = (
        <Button text="Sign up" type="accent" onClick={handleSignUp} />
    );

    return (
        <Modal
            title={
                event.cancelled.length > 1
                    ? 'Who are you replacing?'
                    : 'Sign up?'
            }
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
                                        {getUser(cancelled.id)?.name} (
                                        {getUser(cancelled.id)?.email})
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
