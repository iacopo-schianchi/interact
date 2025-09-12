import {
    BrowserRouter as Router,
    Routes,
    Route,
    Navigate,
} from 'react-router-dom';
import { UserProvider } from '../../context/UserContext';
import EventsRouter from '../pages/Events/EventsRouter';

export default function AuthenticatedRouter() {
    return (
        <UserProvider>
            <Router>
                <Routes>
                    <Route path="/" element={<EventsRouter />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </Router>
        </UserProvider>
    );
}
