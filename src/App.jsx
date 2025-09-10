import './App.css';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import SponsorLogin from './components/pages/Login/Sponsor/SponsorLogin';
import MemberLogin from './components/pages/Login/Member/MemberLogin';

function App() {
    return (
        <Router>
            <Routes>
                <Route path="/login" element={<MemberLogin />} />
                <Route path="/sponsor-login" element={<SponsorLogin />} />
            </Routes>
        </Router>
    );
}

export default App;
