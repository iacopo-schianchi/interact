import './Login.css';
import logo from '../../../assets/logo.png';
import MemberForm from './MemberForm';
import SponsorForm from './SponsorForm';

export default function Login({ role }) {
    return (
        <div className="login">
            <div className="image-container">
                <img className="logo" src={logo} />
            </div>
            <div className="signup-form">
                <h1>Welcome</h1>
                {role === 'member' && <MemberForm />}
                {role === 'sponsor' && <SponsorForm />}
            </div>
        </div>
    );
}
