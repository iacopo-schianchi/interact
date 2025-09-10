import './Login.css';
import logo from '../../../assets/logo.png';
import googleLogo from '../../../assets/google-logo.png';
import Button from '../../reusable/Button/Button';

export default function Login({ role }) {
    return (
        <div className="login">
            <div className="image-container">
                <img className="logo" src={logo} />
            </div>
            <div className="signup-form">
                <h1>Welcome</h1>
                <Button
                    text="Sign in with Google"
                    type="light"
                    size="large"
                    icon={<img src={googleLogo} width={34} height={34}></img>}
                />
            </div>
        </div>
    );
}
