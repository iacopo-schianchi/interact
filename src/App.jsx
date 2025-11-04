import './App.css';
import {
    getAdditionalUserInfo,
    getRedirectResult,
    onAuthStateChanged,
} from 'firebase/auth';
import { auth } from './firebase.js';
import { useEffect, useState } from 'react';
import UnauthenticatedRouter from './components/routers/UnauthenticatedRouter.jsx';
import AuthenticatedRouter from './components/routers/AuthenticatedRouter.jsx';
import AuthenticatedProvider from './components/routers/AuthenticatedProvider.jsx';
import { createStatistics } from './requests/userRequests.js';
import Spinner from './components/reusable/Spinner/Spinner.jsx';
import Button from './components/reusable/Button/Button.jsx';

export default function App() {
    const [authenticated, setAuthenticated] = useState(!!auth.currentUser);
    const [loading, setLoading] = useState(true);
    const [invalidEmail, setInvalidEmail] = useState(false);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
            if (
                firebaseUser?.email &&
                !firebaseUser?.email?.endsWith('@wps.k12.va.us')
            ) {
                setInvalidEmail(true);
                return;
            }
            setAuthenticated(!!firebaseUser);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [auth]);

    useEffect(() => {
        getRedirectResult(auth)
            .then(async (result) => {
                if (!result) return;
                const additionalUserInfo = getAdditionalUserInfo(result);

                if (additionalUserInfo?.isNewUser) {
                    const user = result.user;
                    await createStatistics(
                        user.uid,
                        user.displayName,
                        user.email
                    );
                }
            })
            .catch((error) => {
                console.error('Error getting redirect result:', error);
            });
    }, []);

    if (invalidEmail)
        return (
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: 'calc(100vh - 40px)',
                    padding: '20px',
                    gap: '20px',
                }}
            >
                <h3 style={{ textAlign: 'center' }}>
                    Sorry, you can only sign up with a WPS email.
                </h3>
                <Button
                    text="Log out"
                    bsIcon="box-arrow-right"
                    iconAlignment="right"
                    type="accent"
                    onClick={() => {
                        setAuthenticated(false);
                        setInvalidEmail(false);
                        auth.signOut();
                    }}
                />
            </div>
        );

    if (loading) return <Spinner text="Loading user..." />;

    return authenticated ? (
        <AuthenticatedProvider>
            <AuthenticatedRouter />
        </AuthenticatedProvider>
    ) : (
        <UnauthenticatedRouter />
    );
}
