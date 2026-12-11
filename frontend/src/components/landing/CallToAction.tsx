import { Link } from "react-router-dom";

function CallToAction() {
  return (
    <section className="lp-cta">
      <div className="lp-container">
        <h2>Ready to report a repair concern?</h2>
        <p>
          Open the dashboard to submit a request or check the status of an
          existing one.
        </p>
        <Link to="/signup" className="lp-btn lp-btn-sand">
          Get Started
        </Link>
      </div>
    </section>
  );
}

export default CallToAction;