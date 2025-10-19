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

export default function App() {
    const [authenticated, setAuthenticated] = useState(!!auth.currentUser);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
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

    if (loading) return <p>Loading...</p>; //TODO: spinner

    return authenticated ? (
        <AuthenticatedProvider>
            <AuthenticatedRouter />
        </AuthenticatedProvider>
    ) : (
        <UnauthenticatedRouter />
    );
}
