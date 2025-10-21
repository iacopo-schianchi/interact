import './Login.css';
import googleLogo from '../../../assets/google-logo.png';
import Button from '../../reusable/Button/Button';
import {
    getAdditionalUserInfo,
    GoogleAuthProvider,
    signInWithPopup,
    signInWithRedirect,
} from 'firebase/auth';
import { auth } from '../../../firebase';
import { createStatistics } from '../../../requests/userRequests';
import { useToast } from '../../../context/ToastContext';

const provider = new GoogleAuthProvider();

export default function MemberForm() {
    const { pushToast } = useToast();

    const handleLogin = async () => {
        const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

        try {
            if (isMobile) {
                await signInWithRedirect(auth, provider);
            } else {
                const result = await signInWithPopup(auth, provider);

                const additionalUserInfo = getAdditionalUserInfo(result);
                if (additionalUserInfo?.isNewUser) {
                    const user = result.user;
                    await createStatistics(
                        user.uid,
                        user.displayName,
                        user.email
                    );
                }
            }
        } catch (error) {
            console.error(error);
            pushToast({
                title: 'Error logging in',
                body: 'There was an error logging you in.',
                cancelMs: 4000,
                bsIcon: 'exclamation-circle-fill',
            });
        }
    };

    return (
        <div className="member-form">
            <div className="test"></div>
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
