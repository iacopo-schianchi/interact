import {
    BrowserRouter as Router,
    Routes,
    Route,
    Navigate,
} from 'react-router-dom';
import Events from '../pages/Events/member/Events';
import { UserProvider } from '../../context/UserContext';

export default function AuthenticatedRouter() {
    return (
        <UserProvider>
            <Router>
                <Routes>
                    <Route path="/" element={<Events />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </Router>
        </UserProvider>
    );
}
