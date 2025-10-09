import {
    BrowserRouter as Router,
    Routes,
    Route,
    Navigate,
} from 'react-router-dom';
import { UserProvider } from '../../context/UserContext';
import EventsRouter from '../pages/Events/EventsRouter';
import Navbar from '../reusable/Navbar/Navbar';
import { MeetingProvider } from '../../context/MeetingContext';
import { PreferenceProvider } from '../../context/PreferenceContext';
import { ModalProvider } from '../../context/ModalContext';
import { ToastProvider } from '../../context/ToastContext';

export default function AuthenticatedRouter() {
    const pages = [
        {
            title: 'Events',
            component: <EventsRouter />,
        },
        {
            title: 'Notifications',
            component: <h1>Notifications</h1>,
        },
    ];

    return (
        <UserProvider>
            <ToastProvider>
                <MeetingProvider>
                    <PreferenceProvider>
                        <ModalProvider>
                            <Router>
                                <Routes>
                                    <Route
                                        path="/"
                                        element={<Navbar pageDetails={pages} />}
                                    />
                                    <Route
                                        path="*"
                                        element={<Navigate to="/" replace />}
                                    />
                                </Routes>
                            </Router>
                        </ModalProvider>
                    </PreferenceProvider>
                </MeetingProvider>
            </ToastProvider>
        </UserProvider>
    );
}
