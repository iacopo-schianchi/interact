import {
    BrowserRouter as Router,
    Routes,
    Route,
    Navigate,
} from 'react-router-dom';
import { UserProvider } from '../../context/UserContext';
import EventsRouter from '../pages/Events/EventsRouter';
import Navbar from '../reusable/Navbar/Navbar';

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
            <Router>
                <Routes>
                    <Route path="/" element={<Navbar pageDetails={pages} />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </Router>
        </UserProvider>
    );
}
