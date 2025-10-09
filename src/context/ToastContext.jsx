import { createContext, useContext, useState } from 'react';
import Toast from '../components/reusable/Toast/Toast';
import { v4 as uuidv4 } from 'uuid';

const ToastContext = createContext();

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    const pushToast = (toastInfo) => {
        const id = uuidv4();
        setToasts((prev) => [
            { id, toast: <Toast toastInfo={{ ...toastInfo, id }} /> },
            ...prev,
        ]);
    };

    console.log(toasts);

    const consumeToast = (id) => {
        console.log('Consuming toast of id ', id);
        if (id) {
            setToasts((prev) => prev.filter((p) => p.id !== id));
        } else {
            setToasts((prev) => prev.slice(0, -1));
        }
    };

    return (
        <ToastContext.Provider
            value={{
                toasts,
                pushToast,
                consumeToast,
            }}
        >
            {children}
            <div className="toast-stack">{toasts.map((t) => t.toast)}</div>
        </ToastContext.Provider>
    );
};

export const useToast = () => {
    const context = useContext(ToastContext);
    if (context === undefined) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return context;
};
