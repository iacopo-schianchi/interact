import './App.css';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase.js';
import { useEffect, useState } from 'react';
import UnauthenticatedRouter from './components/routers/UnauthenticatedRouter.jsx';
import AuthenticatedRouter from './components/routers/AuthenticatedRouter.jsx';
import { ModalProvider } from './context/ModalContext.jsx';

export default function App() {
    const [authenticated, setAuthenticated] = useState(!!auth.currentUser);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
            if (firebaseUser) {
                setAuthenticated(true);
            } else {
                setAuthenticated(false);
            }
        });

        return () => unsubscribe();
    }, [auth]);

    return (
        <ModalProvider>
            {authenticated ? (
                <AuthenticatedRouter />
            ) : (
                <UnauthenticatedRouter />
            )}
        </ModalProvider>
    );
}
