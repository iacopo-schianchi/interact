import './App.css';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './components/pages/Login/Login.jsx';

function App() {
    return (
        <Router>
            <Routes>
                <Route path="/login" element={<Login role="member" />} />
                <Route
                    path="/sponsor-login"
                    element={<Login role="sponsor" />}
                />
            </Routes>
        </Router>
    );
}

export default App;
