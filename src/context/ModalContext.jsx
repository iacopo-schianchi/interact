import { createContext, useContext, useState } from 'react';

const ModalContext = createContext();

export const ModalProvider = ({ children }) => {
    const [currentModal, setCurrentModal] = useState(null);

    const openModal = (modal) => {
        setCurrentModal(modal);
    };

    const closeModal = () => {
        setCurrentModal(null);
    };

    return (
        <ModalContext.Provider
            value={{
                currentModal,
                openModal,
                closeModal,
            }}
        >
            {children}
            {currentModal}
        </ModalContext.Provider>
    );
};

export const useModal = () => {
    const context = useContext(ModalContext);
    if (context === undefined) {
        throw new Error('useModal must be used within a ModalProvider');
    }
    return context;
};
