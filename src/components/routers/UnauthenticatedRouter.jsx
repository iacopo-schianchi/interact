import Login from '../pages/Login/Login';
import {
    BrowserRouter as Router,
    Routes,
    Route,
    Navigate,
} from 'react-router-dom';

export default function UnauthenticatedRouter() {
    return (
        <Router>
            <Routes>
                <Route path="/login" element={<Login role="member" />} />
                <Route
                    path="/sponsor-login"
                    element={<Login role="sponsor" />}
                />
                <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
        </Router>
    );
}
