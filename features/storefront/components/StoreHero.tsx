import Image from 'next/image';
import { ArrowRight, BadgeCheck, ChevronLeft, ChevronRight, LockKeyhole, PackageCheck, Sparkles, Zap } from 'lucide-react';
import type { Game } from '@/lib/api';

interface StoreHeroProps {
  game: Game | null;
  image: string | null;
  index: number;
  gameCount: number;
  onSelectIndex: (index: number) => void;
}

export function StoreHero({ game, image, index, gameCount, onSelectIndex }: StoreHeroProps) {
  return (
    <>
      <section aria-label="Featured game" className="store-hero">
        {image && (
          <Image
            key={game?.id}
            src={image}
            alt={`${game?.name ?? 'Game'} featured artwork`}
            fill
            priority
            unoptimized
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="store-hero-image"
          />
        )}
        <div className="store-hero-shade" />
        <div className="store-hero-copy" aria-live="off">
          <p className="store-eyebrow"><Sparkles size={14} /> THE NEXT LEVEL STARTS HERE</p>
          <h1>{game ? <>Top up <span>{game.name}</span><br />in a few taps.</> : <>Your game.<br /><span>Your next level.</span></>}</h1>
          <p>Fast, secure game credits with simple Bakong KHQR checkout.</p>
          <a href="#games" className="store-hero-cta">Explore games <ArrowRight size={17} /></a>
        </div>
        <div className="store-hero-note">
          <span className="store-hero-note-icon"><PackageCheck size={19} /></span>
          <span><strong>Quick and reliable</strong><small>Track your order after checkout</small></span>
        </div>
        {gameCount > 1 && (
          <div className="store-hero-controls" aria-label="Featured games">
            <span>{String(index + 1).padStart(2, '0')} <i>/ {String(gameCount).padStart(2, '0')}</i></span>
            <button type="button" aria-label="Previous featured game" onClick={() => onSelectIndex((index - 1 + gameCount) % gameCount)}>
              <ChevronLeft size={18} />
            </button>
            <button type="button" aria-label="Next featured game" onClick={() => onSelectIndex((index + 1) % gameCount)}>
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </section>
      <section className="store-benefits" aria-label="Store benefits">
        <div><span><Zap size={17} /></span><p><strong>Fast fulfillment</strong><small>Digital delivery, no shipping</small></p></div>
        <div><span><LockKeyhole size={17} /></span><p><strong>Secure checkout</strong><small>Pay with Bakong KHQR</small></p></div>
        <div><span><BadgeCheck size={17} /></span><p><strong>Order tracking</strong><small>Check progress anytime</small></p></div>
      </section>
    </>
  );
}
