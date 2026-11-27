import Link from 'next/link';
import { ArrowRight, ShieldCheck, Zap } from 'lucide-react';

export default function StoreHeader() {
  return (
    <header className="store-header">
      <div className="store-header-inner">
        <Link href="/" aria-label="Nexus home" className="store-brand">
          <span className="store-brand-mark"><Zap size={19} fill="currentColor" /></span>
          <span><strong>NEXUS<span>.</span></strong><small>GAME TOP-UP</small></span>
        </Link>
        <nav className="store-nav-links" aria-label="Main navigation">
          <a href="#games">Games</a>
          <a href="#top-up">How to top up</a>
        </nav>
        <div className="store-header-actions">
          <span className="store-secure-pill"><ShieldCheck size={15} /> Secure payments</span>
          <Link href="/admin" className="store-admin-link">Admin <ArrowRight size={14} /></Link>
        </div>
      </div>
    </header>
  );
}
