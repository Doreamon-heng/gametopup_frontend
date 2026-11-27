import Link from 'next/link';
import { Zap } from 'lucide-react';

export function HowItWorks() {
  return (
    <section id="how-it-works" className="store-how-it-works">
      <div><span className="store-step-label">SIMPLE AND SECURE</span><h2>Top up in three steps</h2></div>
      <div className="store-how-grid">
        <article><span>01</span><strong>Choose your game</strong><p>Browse the catalog and select a title.</p></article>
        <article><span>02</span><strong>Enter player details</strong><p>Pick a package and confirm your account ID.</p></article>
        <article><span>03</span><strong>Pay with Bakong</strong><p>Scan the KHQR and follow your order status.</p></article>
      </div>
    </section>
  );
}

export function StoreFooter() {
  return (
    <footer className="store-footer">
      <Link href="/" className="store-brand">
        <span className="store-brand-mark"><Zap size={17} fill="currentColor" /></span>
        <span><strong>NEXUS<span>.</span></strong><small>GAME TOP-UP</small></span>
      </Link>
      <p>Secure game top-ups powered by Bakong KHQR.</p>
      <span>© 2026 Nexus Topup</span>
    </footer>
  );
}
