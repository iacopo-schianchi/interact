import './Login.css';
import googleLogo from '../../../assets/google-logo.png';
import Button from '../../reusable/Button/Button';
import {
    getAdditionalUserInfo,
    GoogleAuthProvider,
    signInWithPopup,
} from 'firebase/auth';
import { auth } from '../../../firebase';
import { createStatistics } from '../../../requests/userRequests';

const provider = new GoogleAuthProvider();

export default function MemberForm() {
    const handleLogin = async () => {
        try {
            const result = await signInWithPopup(auth, provider);

            const additionalUserInfo = getAdditionalUserInfo(result);

            if (additionalUserInfo?.isNewUser) {
                const user = result.user;

                await createStatistics(user.uid, user.displayName, user.email);
            }
        } catch (error) {
            console.error(error);
            alert('An error occurred'); // TODO: replace with modal
        }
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
