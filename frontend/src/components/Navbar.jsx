import { useState, useEffect } from "react";
import { NavLink, Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    useEffect(() => {
        const handleHashScroll = () => {
            const hash = window.location.hash;
    
            if (hash) {
                const section = document.querySelector(hash);
    
                if (section) {
                    section.scrollIntoView({ behavior: "smooth" });
                }
            }
        };
    
        handleHashScroll();
    
        window.addEventListener("hashchange", handleHashScroll);
    
        return () => {
            window.removeEventListener("hashchange", handleHashScroll);
        };
    }, [location.pathname, location.hash]);

    const [showProfileImage, setShowProfileImage] = useState(false);

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    const dashboardPath = user
        ? `/${user.role}/dashboard`
        : "/login";

    const getInitial = () => {
        return user?.name?.charAt(0)?.toUpperCase() || "U";
    };

    return (
        <>
            <nav className="navbar">
                <Link to="/" className="nav-logo">
                    LearnSphere
                </Link>

                <div className="nav-links">
                    <NavLink to="/" end>
                        Home
                    </NavLink>

                    <Link to="/#courses">
                        Courses
                    </Link>

                    <Link to="/#about">
                        About
                    </Link>

                    {user ? (
                        <>
                            <NavLink to={dashboardPath}>
                                Dashboard
                            </NavLink>

                            <div className="nav-profile-link">
                                <button
                                    type="button"
                                    className="nav-profile-picture-button"
                                    onClick={() => setShowProfileImage(true)}
                                    aria-label="View profile picture"
                                >
                                    <div className="nav-profile-avatar">
                                        {user.profileImage ? (
                                            <img
                                                src={user.profileImage}
                                                alt="Profile"
                                            />
                                        ) : (
                                            <span>{getInitial()}</span>
                                        )}
                                    </div>
                                </button>

                                <NavLink to="/profile">
                                    Profile
                                </NavLink>
                            </div>

                            <button
                                className="nav-logout-btn"
                                onClick={handleLogout}
                            >
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <NavLink to="/login">
                                Login
                            </NavLink>

                            <NavLink to="/signup">
                                Sign Up
                            </NavLink>
                        </>
                    )}
                </div>
            </nav>

            {showProfileImage && user && (
                <div
                    className="profile-image-overlay"
                    onClick={() => setShowProfileImage(false)}
                >
                    <div
                        className="profile-image-popup"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            className="profile-image-close"
                            onClick={() => setShowProfileImage(false)}
                            aria-label="Close"
                        >
                            &times;
                        </button>

                        {user.profileImage ? (
                            <img
                                src={user.profileImage}
                                alt="Profile picture"
                            />
                        ) : (
                            <span>{getInitial()}</span>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}

export default Navbar;
