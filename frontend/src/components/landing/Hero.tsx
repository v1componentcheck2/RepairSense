import { Link } from "react-router-dom";
import { PREVIEW_TICKETS } from "../../constants/landing";

function Hero() {
  return (
    <section className="lp-hero">
      <div className="lp-container lp-hero-inner">
        <div className="lp-hero-text">
          <span className="lp-eyebrow">Campus Maintenance System</span>
          <h1>Campus repairs, reported and tracked in one place.</h1>
          <p>
            RepairSense helps students and staff report maintenance issues and
            follow them until they’re fixed.
          </p>
          <div className="lp-hero-actions">
            <Link to="/signup" className="lp-btn lp-btn-light">
              Get Started
            </Link>
            <a href="#how-it-works" className="lp-btn lp-btn-outline">
              See How It Works
            </a>
          </div>
        </div>

        <div className="lp-preview" aria-hidden="true">
          <div className="lp-preview-head">
            <span>Recent requests</span>
            <small>Sample view</small>
          </div>
          {PREVIEW_TICKETS.map((ticket) => (
            <div className="lp-preview-row" key={ticket.title}>
              <div>
                <strong>{ticket.title}</strong>
                <small>
                  {ticket.category} · {ticket.location}
                </small>
              </div>
              <span className={`lp-pill lp-pill-${ticket.statusKey}`}>
                {ticket.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Hero;