import { Link } from "react-router-dom";
import logo from "../../assets/RepairSenseLogo_RemovedBackground.png";
import { NAV_LINKS } from "../../constants/landing";

function LandingNavbar() {
  return (
    <header className="lp-nav">
      <div className="lp-container lp-nav-inner">
        <a href="#top" className="lp-brand">
          <img src={logo} alt="RepairSense logo" width={40} height={40} />
          <span>
            Repair<span className="lp-brand-accent">Sense</span>
          </span>
        </a>

        <nav className="lp-nav-links" aria-label="Main">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>
        
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Link to="/login" className="lp-btn lp-btn-primary">
            Log In
          </Link>

          <Link to="/signup" className="lp-btn lp-btn-primary">
            Sign Up
          </Link>
        </div>
      </div>
    </header>
  );
}

export default LandingNavbar;