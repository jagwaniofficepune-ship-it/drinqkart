import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Building2, ShieldCheck, ChartColumnIncreasing, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import StoreMap from './StoreMap';
import './Landing.css';

const jobs = [
  ['Store Manager', 'Day Shift', 'Pune (Hinjewadi) & Navi Mumbai (Kharghar)'],
  ['Inventory & Excise Executive', 'Compliance', 'Pune (Hinjewadi Phase 3)'],
  ['Retail Floor Associate', 'Rotational', 'Mumbai (Bandra) & Kharghar'],
  ['Accounts & Operations Coordinator', 'Corporate', 'Pune Corporate Office'],
];

const SUPABASE_ASSETS = 'https://yxtvvjijtraobzaqdevz.supabase.co/storage/v1/object/public/user_assets';

const photos = [
  [`${SUPABASE_ASSETS}/Kunal%20Fine%20Wine%20Store%20Image.png`, 'The Liquor Story storefront'],
  [`${SUPABASE_ASSETS}/about%20us%20image.png`, 'Whisky collection'],
  [`${SUPABASE_ASSETS}/TLS%20-%20vishal%20Frunt%20final%20image.png`, 'The Liquor Story entrance'],
  [`${SUPABASE_ASSETS}/our%20mission%20image.png`, 'Spirits display'],
  [`${SUPABASE_ASSETS}/Kunal%20wine%20frunt%20side%20image.png`, 'Flagship store exterior'],
  [`${SUPABASE_ASSETS}/A1.png`, 'Store shelves'],
];

function Application({ role }) {
  function compose(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const body = ['Name', 'Email', 'Mobile'].map(key => key + ': ' + fields.get(key)).join('\n');
    window.location.href = 'mailto:careers@drinqkart.com?subject=' +
      encodeURIComponent('Application for ' + role) + '&body=' + encodeURIComponent(body);
  }

  return (
    <>
      <span className="eyebrow">HR Recruitment</span>
      <h2 id="panel-title">Apply for {role}</h2>
      <p className="lead">Send your application to careers@drinqkart.com. You can attach your résumé in your email app.</p>
      <form onSubmit={compose}>
        <input required name="Name" aria-label="Full name" autoComplete="name" placeholder="Full Name" />
        <input required type="email" name="Email" aria-label="Email address" autoComplete="email" placeholder="Email Address" />
        <input required type="tel" name="Mobile" aria-label="Mobile number" autoComplete="tel" pattern="[0-9]{10}" placeholder="Mobile Number (10 digits)" />
        <button className="btn btn-gold">Continue to email</button>
      </form>
    </>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const [panel, setPanel] = useState('');
  const [role, setRole] = useState('');
  const [photo, setPhoto] = useState(null);
  const dialog = useRef(null);
  const lightbox = useRef(null);

  function openPanel(name) {
    setPanel(name);
    setRole('');
    dialog.current.showModal();
    dialog.current.scrollTop = 0;
  }

  const links = (
    <>
      <button className={panel === 'Careers' ? 'on' : ''} onClick={() => openPanel('Careers')}>Careers</button>
      <button className={panel === 'Media' ? 'on' : ''} onClick={() => openPanel('Media')}>Media</button>
    </>
  );

  return (
    <div className="dk-landing">
      <header className="nav">
        <Link to="/" className="logo">
          <img src="/drinqkart.svg" alt="" />
          <span>Drinq<b>Kart</b></span>
        </Link>
        <nav className="menu">
          <button className={!panel ? 'on' : ''} onClick={() => window.scrollTo(0, 0)}>Home</button>
          {links}
        </nav>
        <Link to="/login" className="btn btn-gold">{user ? 'Dashboard' : 'Log In'}</Link>
      </header>
      <nav className="m-links">{links}</nav>

      <section className="hero">
        <div className="hero-copy">
          <span className="pill eyebrow"><i />Corporate Retail · Maharashtra</span>
          <h1>Precision Management for <em>Fine Spirits.</em></h1>
          <p>DRINQKART empowers modern liquor retail operations through intelligent management, streamlined processes, regulatory compliance, and precision-driven inventory control.</p>
          <div className="actions">
            <button className="btn btn-gold" onClick={() => openPanel('Careers')}>View Careers</button>
            <Link className="btn btn-line" to="/login">{user ? 'Open dashboard' : 'Employee Login'} →</Link>
          </div>
          <div className="chips">
            <div className="chip"><Building2 /><div><small>Retail Flagships</small><b>Pune &amp; Mumbai</b></div></div>
            <div className="chip"><ShieldCheck /><div><small>Compliance</small><b>Excise &amp; Audit Ready</b></div></div>
            <div className="chip"><ChartColumnIncreasing /><div><small>Operations</small><b>Unified Store SOPs</b></div></div>
          </div>
        </div>
        <StoreMap />
      </section>
      <footer className="foot">
        <span>© 2026 DRINQKART Retail Pvt. Ltd.</span>
        <Link to="/storefront">Explore stores</Link>
        <span>Please drink responsibly. Sale only to persons above the legal drinking age.</span>
      </footer>

      <dialog ref={dialog} className={role ? 'panel sm' : 'panel'} aria-labelledby="panel-title"
        onClose={e => { if (!e.currentTarget.open) setPanel(''); }} onClick={e => { if (e.target === e.currentTarget) dialog.current.close(); }}>
        <button className="x" onClick={() => dialog.current.close()} aria-label="Close"><X size={18} /></button>
        {panel === 'Careers' && (role ? <Application role={role} /> : (
          <>
            <span className="eyebrow">Talent &amp; Operations</span>
            <h2 id="panel-title">Careers at DRINQKART</h2>
            <p className="lead">{jobs.length} active openings across our stores and corporate office.</p>
            <div className="jobs">
              {jobs.map(([title, shift, location]) => (
                <div className="job" key={title}>
                  <div><span className="tag">Full-Time · {shift}</span><h3>{title}</h3><p>{location}</p></div>
                  <button className="btn btn-dark" onClick={() => { setRole(title); dialog.current.scrollTop = 0; }}>Apply</button>
                </div>
              ))}
            </div>
          </>
        ))}
        {panel === 'Media' && (
          <>
            <span className="eyebrow">Corporate Gallery</span>
            <h2 id="panel-title">Store &amp; Brand Media</h2>
            <p className="lead">Tap any picture to view it full size.</p>
            <div className="gallery">
              {photos.map(([file, alt]) => (
                <button key={file} onClick={() => { setPhoto({ file, alt }); lightbox.current.showModal(); }}>
                  <img loading="lazy" src={file} alt={alt} />
                </button>
              ))}
            </div>
          </>
        )}
      </dialog>
      <dialog ref={lightbox} className="photo" aria-label={photo?.alt} onClick={() => lightbox.current.close()}>
        <button className="x" aria-label="Close image"><X size={18} /></button>
        {photo && <img src={'/' + photo.file} alt={photo.alt} />}
      </dialog>
    </div>
  );
}
