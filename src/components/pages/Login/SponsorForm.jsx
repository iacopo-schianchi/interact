import { useState } from 'react';
import Button from '../../reusable/Button/Button';
import Input from '../../reusable/Input/Input';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../../firebase';

export default function SponsorForm() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const errorText = {
        'auth/invalid-email': 'Invalid email',
        'auth/user-disabled': 'This sponsor account has been disabled',
        'auth/user-not-found': 'Incorrect email or password',
        'auth/wrong-password': 'Invalid password',
        'auth/invalid-credential': 'Incorrect email or password',
        'auth/too-many-requests': 'Too many login attempts; try again later',
    };

    async function handleLogin() {
        try {
            if (!email && !password) {
                setError('Please enter your email and password');
                return;
            } else if (!email) {
                setError('Please enter your email');
                return;
            } else if (!password) {
                setError('Please enter your password');
                return;
            }
            await signInWithEmailAndPassword(auth, email, password);
        } catch (err) {
            setError(errorText[err.code] ?? 'An error occurred');
            console.log(err.code);
        }
    }

    return (
        <div className="sponsor-form">
            <div className="input-container">
                <Input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    type="email"
                    bsIcon="envelope"
                />
                <Input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    type="password"
                    bsIcon="lock"
                />
            </div>
            <Button text="Log in" onClick={handleLogin} type="dark" />
            {error && <p className="error-text">{error}</p>}
        </div>
    );
}
