import React, { useState, useRef, useEffect } from 'react';
import './Navbar.css';
import Button from '../Button/Button';
import { auth } from '../../../firebase';

export default function Navbar({ pageDetails }) {
    const [pages, setPages] = useState(
        pageDetails.map((page, i) => ({ ...page, open: i === 0 }))
    );
    const [bgStyle, setBgStyle] = useState({ left: 10, width: 89.72 });
    const btnRefs = useRef([]);
    const [profileImg, setProfileImg] = useState(
        <img
            src={auth.currentUser.photoURL}
            className="profile-img"
            onError={onLoadError}
        />
    );

    function openPage(newIndex) {
        setPages((prevPages) =>
            prevPages.map((page, pageIndex) => {
                if (pageIndex === newIndex) return { ...page, open: true };
                return { ...page, open: false };
            })
        );
    }

    function onLoadError() {
        setProfileImg(
            <div className="img-backup">
                {auth?.currentUser?.displayName?.[0]}
            </div>
        );
    }

    useEffect(() => {
        const activeIndex = pages.findIndex((page) => page.open);
        const activeBtn = btnRefs.current[activeIndex];
        if (activeBtn) {
            setBgStyle({
                transitionDuration: '0.2s',
                left: activeBtn.offsetLeft,
                width: activeBtn.offsetWidth,
            });
        }
    }, [pages]);

    // TODO: set profile img to other on error and resize. Set backup img to div w/ initials

    return (
        <>
            <div className="navbar">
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
                style={{ height: btnRefs?.current?.[0]?.offsetHeight + 21.3 }}
            >
                <h4>{auth?.currentUser?.displayName || 'Guest user'}</h4>
                {profileImg}
            </div>
            {pages.find((page) => page.open)?.component}
        </>
    );
}
