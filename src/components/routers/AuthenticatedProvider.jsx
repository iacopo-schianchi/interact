import { UserProvider } from '../../context/UserContext';
import { MeetingProvider } from '../../context/MeetingContext';
import { PreferenceProvider } from '../../context/PreferenceContext';
import { ModalProvider } from '../../context/ModalContext';
import { ToastProvider } from '../../context/ToastContext';

export default function AuthenticatedProvider({ children }) {
    return (
        <UserProvider>
            <ToastProvider>
                <MeetingProvider>
                    <PreferenceProvider>
                        <ModalProvider>{children}</ModalProvider>
                    </PreferenceProvider>
                </MeetingProvider>
            </ToastProvider>
        </UserProvider>
    );
}
