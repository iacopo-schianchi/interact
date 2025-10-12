import './App.css';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase.js';
import { useEffect, useState } from 'react';
import UnauthenticatedRouter from './components/routers/UnauthenticatedRouter.jsx';
import AuthenticatedRouter from './components/routers/AuthenticatedRouter.jsx';
import { ModalProvider } from './context/ModalContext.jsx';
import AuthenticatedProvider from './components/routers/AuthenticatedProvider.jsx';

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

    if (loading) return <p>Loading...</p>; //TODO: spinner

    return authenticated ? (
        <AuthenticatedProvider>
            <AuthenticatedRouter />
        </AuthenticatedProvider>
    ) : (
        <UnauthenticatedRouter />
    );
}
