import { useState, useRef, useEffect } from 'react';
import './Navbar.css';
import Button from '../Button/Button';

export default function Navbar({ pageDetails }) {
    const [pages, setPages] = useState(
        pageDetails.map((page, i) => ({ ...page, open: i === 0 }))
    );
    const [bgStyle, setBgStyle] = useState({ left: 0, width: 0 });
    const btnRefs = useRef([]);

    const openPage = (newIndex) => {
        setPages((prevPages) =>
            prevPages.map((page, pageIndex) => {
                if (pageIndex === newIndex) return { ...page, open: true };
                return { ...page, open: false };
            })
        );
    };

    useEffect(() => {
        const activeIndex = pages.findIndex((page) => page.open);
        const activeBtn = btnRefs.current[activeIndex];
        if (activeBtn) {
            setBgStyle({
                left: activeBtn.offsetLeft,
                width: activeBtn.offsetWidth,
            });
        }
    }, [pages]);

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
            {pages.find((page) => page.open)?.component}
        </>
    );
}
