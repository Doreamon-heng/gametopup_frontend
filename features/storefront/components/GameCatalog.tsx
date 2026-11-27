import Image from 'next/image';
import { ArrowRight, Check, Gamepad2 } from 'lucide-react';
import { getGameImageUrl } from '@/lib/api';
import type { Game } from '@/lib/api';

interface GameCatalogProps {
  games: Game[];
  loading: boolean;
  selectedGameId: number | null;
  onChooseGame: (game: Game) => void;
}

export default function GameCatalog({
  games,
  loading,
  selectedGameId,
  onChooseGame,
}: GameCatalogProps) {
  return (
    <section id="games" className="store-section">
      <div className="store-section-heading">
        <div>
          <span className="store-step-label">01 / PICK YOUR GAME</span>
          <h2>Find your game</h2>
          <p>Choose a title to see its available top-ups.</p>
        </div>
        <span className="store-count">
          {loading ? 'Loading catalog' : `${games.length} ${games.length === 1 ? 'game' : 'games'} available`}
        </span>
      </div>
      {loading ? (
        <div className="store-game-grid">
          {[0, 1, 2].map((item) => <div key={item} className="store-game-skeleton" />)}
        </div>
      ) : games.length ? (
        <div className="store-game-grid">
          {games.map((game) => {
            const imageUrl = getGameImageUrl(game.icon_url || game.banner_url);
            const isSelected = selectedGameId === game.id;

            return (
              <button
                type="button"
                key={game.id}
                onClick={() => onChooseGame(game)}
                aria-pressed={isSelected}
                className={`store-game-card ${isSelected ? 'is-selected' : ''}`}
              >
                <span className="store-game-art">
                  {imageUrl
                    ? <Image src={imageUrl} alt={`${game.name} artwork`} fill unoptimized sizes="100px" className="object-cover" />
                    : <Gamepad2 size={31} />}
                  <span className="store-game-art-shade" />
                  <span className="store-game-category">{game.category}</span>
                </span>
                <span className="store-game-meta"><strong>{game.name}</strong><small>{game.publisher}</small></span>
                <span className="store-game-action">
                  {isSelected ? <><Check size={15} /> Selected</> : <>View packages <ArrowRight size={14} /></>}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="store-empty"><Gamepad2 size={28} /><strong>No games available yet</strong><span>Please check back soon.</span></div>
      )}
    </section>
  );
}
