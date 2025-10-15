import { useState, useRef, useEffect } from 'react';
import './Navbar.css';
import Button from '../Button/Button';
import { auth } from '../../../firebase';
import { useParams } from 'react-router-dom';
import { useUser } from '../../../context/UserContext';
import sponsorLogo from '../../../assets/profile-logo.png';
import { useModal } from '../../../context/ModalContext';
import QRCodeModal from './QRCodeModal';

export default function Navbar({ pageDetails }) {
    const { pageIndex } = useParams();
    const initialIndex =
        typeof Number(pageIndex) === 'number' &&
        !isNaN(pageIndex) &&
        pageIndex < pageDetails.length &&
        pageIndex >= 0
            ? pageIndex
            : 0;

    const [pages, setPages] = useState(
        pageDetails.map((page, i) => ({
            ...page,
            open: i == initialIndex,
        }))
    );
    const [bgStyle, setBgStyle] = useState({ left: 10, width: 89.72 });
    const btnRefs = useRef([]);
    const [menuOpen, setMenuOpen] = useState(false);
    const [profileImg, setProfileImg] = useState(
        <img
            src={auth.currentUser?.photoURL}
            className="profile-img"
            onError={onLoadError}
        />
    );
    const { user } = useUser();
    const { openModal } = useModal();
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);

    function openPage(newIndex) {
        setPages((prevPages) =>
            prevPages.map((page, pageIndex) =>
                pageIndex === newIndex
                    ? { ...page, open: true }
                    : { ...page, open: false }
            )
        );
        setMenuOpen(false);
    }

    function onLoadError() {
        setProfileImg(
            <div className="img-backup">
                {auth?.currentUser?.displayName?.[0] || '?'}
            </div>
        );
    }

    function showQRCode() {
        openModal(<QRCodeModal uid={auth.currentUser.uid} />);
    }

    useEffect(() => {
        function handleResize() {
            if (window.innerWidth <= 930) return;
            const activeIndex = pages.findIndex((page) => page.open);
            const activeBtn = btnRefs.current[activeIndex];
            if (activeBtn) {
                setBgStyle({
                    transition:
                        'left 0.2s ease, width 0.2s ease, background-color 0s',
                    left: activeBtn.offsetLeft,
                    width: activeBtn.offsetWidth,
                });
            }
        }
        handleResize();

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [pages]);

    useEffect(() => {
        if (user?.role === 'sponsor') {
            setProfileImg(
                <img
                    src={sponsorLogo}
                    className="profile-img"
                    onError={onLoadError}
                />
            );
        }
    }, [user]);

    return (
        <>
            <div className={`navbar ${menuOpen ? 'open' : ''}`}>
                <button
                    className="hamburger"
                    onClick={() => setMenuOpen((prev) => !prev)}
                >
                    <i className={`bi ${menuOpen ? 'bi-x' : 'bi-list'}`} />
                </button>
                <div className="selection-bg" style={bgStyle} />
                {pages.map((page, i) => (
                    <Button
                        key={i}
                        ref={(el) => (btnRefs.current[i] = el)}
                        text={page.title}
                        type={
                            page.open ? 'transparent selected' : 'transparent'
                        }
                        onClick={() => openPage(i)}
                    />
                ))}
            </div>

            <div
                className="user-info-container"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
            >
                <button style={{ all: 'unset' }}> {profileImg}</button>
                {profileMenuOpen && (
                    <div className="profile-menu">
                        {user?.role === 'member' && (
                            <Button
                                text="Show QR code"
                                bsIcon="qr-code"
                                type="transparent"
                                onClick={showQRCode}
                            />
                        )}
                        <Button
                            text="Sign out"
                            bsIcon="box-arrow-right"
                            type="dark"
                            onClick={() => auth.signOut()}
                        />
                    </div>
                )}
            </div>

            {pages.find((page) => page.open)?.component}
        </>
    );
}
