import {
    BrowserRouter as Router,
    Routes,
    Route,
    Navigate,
} from 'react-router-dom';
import { useUser } from '../../context/UserContext';
import EventsRouter from '../pages/Events/EventsRouter';
import Navbar from '../reusable/Navbar/Navbar';
import Attendance from '../pages/Attendance/Attendance';
import EventAttendance from '../pages/Attendance/EventAttendance';
import MemberStatistics from '../pages/Statistics/MemberStatistics';
import OfficerStatistics from '../pages/Statistics/OfficerStatistics';
import SponsorSettings from '../pages/SponsorSettings/SponsorSettings';
import MeetingAttendance from '../pages/MeetingAttendance/MeetingAttendance';
import EventPictures from '../pages/EventPictures/EventPictures';
import OfficerEventPictures from '../pages/EventPictures/OfficerEventPictures';

export default function AuthenticatedRouter() {
    const { user } = useUser();

    const pages = {
        member: [
            {
                title: 'Events',
                component: <EventsRouter />,
            },
            {
                title: 'Event Pictures',
                component: <EventPictures />,
            },
            {
                title: 'Statistics',
                component: <MemberStatistics />,
            },
        ],
        officer: [
            {
                title: 'Events',
                component: <EventsRouter />,
            },
            {
                title: 'Attendance',
                component: <MeetingAttendance />,
            },
            {
                title: 'Event Attendance',
                component: <Attendance />,
            },
            {
                title: 'Pictures',
                component: <OfficerEventPictures />,
            },
            {
                title: 'Statistics',
                component: <OfficerStatistics />,
            },
        ],
        sponsor: [
            {
                title: 'Events',
                component: <EventsRouter />,
            },
            {
                title: 'Attendance',
                component: <MeetingAttendance />,
            },
            {
                title: 'Event Attendance',
                component: <Attendance />,
            },
            {
                title: 'Pictures',
                component: <OfficerEventPictures />,
            },
            {
                title: 'Statistics',
                component: <OfficerStatistics />,
            },
            {
                title: 'Settings',
                component: <SponsorSettings />,
            },
        ],
    };

    if (!user?.role) return;

    return (
        <Router>
            <Routes>
                <Route
                    path="/:pageIndex?"
                    element={
                        <Navbar
                            pageDetails={pages[user.role] ?? pages.member}
                        />
                    }
                />
                <Route
                    path="/attendance/:meetingId/:eventId"
                    element={<EventAttendance />}
                />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </Router>
    );
}
