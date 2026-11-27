import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  Check,
  Diamond,
  Gamepad2,
  LockKeyhole,
  PackageCheck,
  ShieldCheck,
  WalletCards,
} from 'lucide-react';
import { getGameImageUrl } from '@/lib/api';
import { packageNameForGame } from '@/lib/gamePackages';
import type { Game, Package } from '@/lib/api';

interface PurchaseSectionProps {
  selectedGame: Game | null;
  packages: Package[];
  selectedPackage: Package | null;
  selectedPackageId: number | null;
  pendingOrderNumber: string | null;
  playerId: string;
  zoneId: string;
  checkingPreviousOrder: boolean;
  submitting: boolean;
  canCheckout: boolean;
  error: string;
  onSelectPackage: (packageId: number) => void;
  onPlayerIdChange: (value: string) => void;
  onZoneIdChange: (value: string) => void;
  onCheckout: () => void;
}

const formatUsdPrice = (pkg: Package) => `$${Number(pkg.price_usd).toFixed(2)}`;

export default function PurchaseSection({
  selectedGame,
  packages,
  selectedPackage,
  selectedPackageId,
  pendingOrderNumber,
  playerId,
  zoneId,
  checkingPreviousOrder,
  submitting,
  canCheckout,
  error,
  onSelectPackage,
  onPlayerIdChange,
  onZoneIdChange,
  onCheckout,
}: PurchaseSectionProps) {
  const selectedGameImage = selectedGame
    ? getGameImageUrl(selectedGame.icon_url || selectedGame.banner_url)
    : null;

  return (
    <section id="top-up" className="store-purchase-layout">
      <div className="store-package-panel">
        <div className="store-panel-heading">
          <div>
            <span className="store-step-label">02 / CHOOSE A TOP-UP</span>
            <h2>{selectedGame ? `${selectedGame.name} packages` : 'Available packages'}</h2>
          </div>
          <span className="store-package-count">{packages.length} options</span>
        </div>
        {!selectedGame ? (
          <div className="store-empty store-empty-compact">
            <Gamepad2 size={24} /><strong>Choose a game first</strong><span>Your available packages will appear here.</span>
          </div>
        ) : packages.length ? (
          <div className="store-package-grid">
            {packages.map((pkg) => {
              const isSelected = selectedPackageId === pkg.id;
              const displayName = packageNameForGame(pkg.name, selectedGame.name);
              const isDiamondPackage = /diamond/i.test(displayName);
              const isPassPackage = /weekly|week\s*pass|monthly|subscription|pass/i.test(displayName);
              const packageImage = getGameImageUrl(pkg.image_url);

              return (
                <button
                  type="button"
                  key={pkg.id}
                  onClick={() => onSelectPackage(pkg.id)}
                  aria-pressed={isSelected}
                  className={`store-package-card ${isSelected ? 'is-selected' : ''}`}
                >
                  <span className="store-package-icon">
                    {packageImage
                      ? <Image src={packageImage} alt={`${displayName} artwork`} fill unoptimized sizes="46px" className="object-cover" />
                      : isPassPackage
                        ? <CalendarDays size={20} />
                        : isDiamondPackage
                          ? <Diamond size={20} />
                          : <PackageCheck size={20} />}
                  </span>
                  {pkg.badge && <span className="store-package-badge">{pkg.badge}</span>}
                  <strong>{displayName}</strong>
                  <span className="store-package-price">{formatUsdPrice(pkg)}</span>
                  <span className="store-package-check">{isSelected && <Check size={13} />}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="store-empty store-empty-compact">
            <WalletCards size={24} /><strong>No packages yet</strong><span>There are no top-up options for this game right now.</span>
          </div>
        )}
      </div>

      <aside className="store-order-panel" aria-label="Order details">
        <div className="store-order-heading">
          <span className="store-step-label">03 / PLAYER DETAILS</span>
          <span className="store-order-lock"><LockKeyhole size={15} /></span>
        </div>
        <h2>Almost there</h2>
        <p className="store-order-intro">Enter your player details to continue.</p>
        {pendingOrderNumber && (
          <div role="status" className="store-pending-order">
            <strong>You have a payment waiting</strong>
            <span>Resume your existing payment before creating another order.</span>
            <Link href={`/checkout/${encodeURIComponent(pendingOrderNumber)}`}>
              Resume payment <ArrowRight size={15} />
            </Link>
          </div>
        )}
        {selectedGame ? (
          <div className="store-selected-game">
            <span className="store-selected-game-art">
              {selectedGameImage
                ? <Image src={selectedGameImage} alt="" fill unoptimized sizes="52px" className="object-cover" />
                : <Gamepad2 size={21} />}
            </span>
            <span><strong>{selectedGame.name}</strong><small>{selectedPackage?.name ?? 'Select a package'}</small></span>
          </div>
        ) : (
          <div className="store-selected-game store-selected-empty"><Gamepad2 size={20} /><span>Choose a game to start</span></div>
        )}
        <div className="store-form-fields">
          <label htmlFor="player-id">
            Player ID <i>*</i>
            <input
              id="player-id"
              autoComplete="off"
              maxLength={100}
              value={playerId}
              onChange={(event) => onPlayerIdChange(event.target.value)}
              placeholder="Enter your Player ID"
              disabled={!selectedGame}
            />
            <small>Enter the ID connected to your game account.</small>
          </label>
          {selectedGame?.has_zone_id && (
            <label htmlFor="zone-id">
              Zone / Server ID <i>*</i>
              <input
                id="zone-id"
                autoComplete="off"
                maxLength={100}
                value={zoneId}
                onChange={(event) => onZoneIdChange(event.target.value)}
                placeholder="Enter your Zone ID"
              />
            </label>
          )}
        </div>
        <div className="store-order-total">
          <div><span>Payment method</span><strong><span className="store-khqr-mark">K</span> Bakong KHQR</strong></div>
          <div className="store-total-line">
            <span>Total <small>USD</small></span>
            <strong>{selectedPackage ? formatUsdPrice(selectedPackage) : '—'}</strong>
          </div>
        </div>
        {error && <p role="alert" className="store-error">{error}</p>}
        <button type="button" disabled={!canCheckout} onClick={onCheckout} className="store-submit-button">
          {pendingOrderNumber
            ? 'Resume the payment above'
            : checkingPreviousOrder
              ? 'Checking previous payment…'
              : submitting
                ? 'Creating your order…'
                : 'Continue to payment'}
          {!submitting && !pendingOrderNumber && !checkingPreviousOrder && <ArrowRight size={17} />}
        </button>
        <p className="store-payment-note"><ShieldCheck size={14} /> Your payment details are protected.</p>
      </aside>
    </section>
  );
}
