import './Login.css';
import googleLogo from '../../../assets/google-logo.png';
import Button from '../../reusable/Button/Button';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from '../../../firebase';

const provider = new GoogleAuthProvider();

export default function MemberForm() {
    const handleLogin = () => {
        signInWithPopup(auth, provider).catch((error) => {
            console.error(error);
            alert('An error occurred'); // TODO: modal errors
        });
    };

    return (
        <div className="member-form">
            <Button
                text="Continue with Google"
                onClick={handleLogin}
                type="light"
                size="large"
                icon={<img src={googleLogo} width={34} height={34}></img>}
            />
        </div>
    );
}
