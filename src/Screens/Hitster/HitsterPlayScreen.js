import LoadingIndicator from "Components/LoadingIndicator";
import React, { useContext, useEffect, useRef, useState } from "react";
import HitsterContext from "store/hitster-context";
import SpotifyContext from "store/spotify-context";
import HitsterScreen from "./HitsterScreen";
import HitsterKaartje from "Components/HitsterComponents/HitsterKaartje";
import Timeline from "Components/HitsterComponents/Timeline";
import { GiBuyCard } from "react-icons/gi";
import { FaArrowLeft, FaCoins, FaCrown } from "react-icons/fa";
import { TbCardsFilled } from "react-icons/tb";

import "../../style/Hitster/HitsterPlayScreen.css";

const TIMELINE_PREVIEW_MS = 2000;

const Scoreboard = ({ players, currentPlayerIndex }) => {
  const listRef = useRef(null);
  const [fade, setFade] = useState({ left: false, right: false });

  const mostCards = Math.max(...players.map((p) => p.timeline.length));
  const leaders = players.filter((p) => p.timeline.length === mostCards);
  // Only crown a single leader with at least one card.
  const leaderName =
    mostCards > 0 && leaders.length === 1 ? leaders[0].name : null;

  const updateFade = () => {
    const list = listRef.current;
    if (!list) return;
    setFade({
      left: list.scrollLeft > 1,
      right: list.scrollLeft + list.clientWidth < list.scrollWidth - 1,
    });
  };

  useEffect(() => {
    updateFade();
    window.addEventListener("resize", updateFade);
    return () => window.removeEventListener("resize", updateFade);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [players.length]);

  useEffect(() => {
    const list = listRef.current;
    const current = list?.children[currentPlayerIndex];
    if (!current) return;
    list.scrollTo({
      left: current.offsetLeft - (list.clientWidth - current.clientWidth) / 2,
      behavior: "smooth",
    });
  }, [currentPlayerIndex]);

  return (
    <ol
      ref={listRef}
      onScroll={updateFade}
      className={`hitster_scoreboard ${fade.left ? "fade_left" : ""} ${
        fade.right ? "fade_right" : ""
      }`}
      aria-label="Scoreboard"
    >
      {players.map((player, idx) => (
        <li
          key={player.name}
          className={`hitster_scoreboard_player ${
            idx === currentPlayerIndex ? "current" : ""
          }`}
          style={{ "--player-color": player.color }}
          aria-current={idx === currentPlayerIndex ? "true" : undefined}
        >
          <span className="hitster_scoreboard_name" title={player.name}>
            {player.name === leaderName && (
              <FaCrown className="hitster_scoreboard_crown" aria-label="Leader" />
            )}
            <span className="hitster_scoreboard_name_text">{player.name}</span>
          </span>
          <span className="hitster_scoreboard_stats">
            <span className="hitster_scoreboard_stat" title="Cards">
              <TbCardsFilled /> {player.timeline.length}
            </span>
            <span className="hitster_scoreboard_stat coins" title="Coins">
              <FaCoins /> {player.coins}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
};

const HitsterPlayScreen = () => {
  const ctx = useContext(SpotifyContext);
  const hitsterContext = useContext(HitsterContext);

  const [firstPlay, setFirstPlay] = useState(false);


  const [ableToHitster, setAbleToHitster] = useState(false);

  const [currentHitsterAttempt, setCurrentHitsterAttempt] = useState(null);

  const onPlayPause = () => {
    if (!firstPlay) {
      // @ts-ignore
      ctx.playTrack(hitsterContext.currentTrack.id);
      setFirstPlay(true);
    } else {
      ctx.togglePlay();
    }
  };

  useEffect(() => {
    if (hitsterContext.currentTrack) {
      setFirstPlay(false);
    }
  }, [hitsterContext.currentTrack]);

  const onLockIn = () => {
    hitsterContext.setGamePhase("lockedIn");
    setAbleToHitster(true);
  };

  const onHitster = (indicator) => {
    hitsterContext.setGamePhase("tryingToHitster");
    setCurrentHitsterAttempt(indicator);
  };

  const addedCard = hitsterContext.lastAddedCard;
  const addedCardOwner = addedCard
    ? hitsterContext.gameOverview.players.find(
        (p) => p.name === addedCard.playerName
      ) ?? null
    : null;

  const [flyDoneId, setFlyDoneId] = useState(null);
  const isFlying = addedCard !== null && flyDoneId !== addedCard.id;

  // After the fly-in, keep the recipient's timeline on screen briefly before switching back.
  useEffect(() => {
    if (addedCard === null || flyDoneId !== addedCard.id) return;
    const timeout = setTimeout(
      hitsterContext.clearLastAddedCard,
      TIMELINE_PREVIEW_MS
    );
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyDoneId, addedCard?.id]);

  return (
    <HitsterScreen key={hitsterContext.gameKey}>
      <div className="hitster_play_screen_outer">
        <Scoreboard
          players={hitsterContext.gameOverview.players}
          currentPlayerIndex={hitsterContext.gameOverview.currentPlayer}
        />
        <div className="hitster_play_screen_new_card">
          {isFlying && (
            <div
              key={addedCard.id}
              className="hitster_card_fly"
              role="status"
              onAnimationEnd={(e) => {
                if (e.target === e.currentTarget) {
                  setFlyDoneId(addedCard.id);
                }
              }}
            >
              <div
                className="hitster_kaartje_outer"
                style={{ backgroundColor: addedCard.track.color }}
              >
                <div className="hitster_kaartje_revealed_text artist">
                  <span className="truncate_text">
                    {addedCard.track.artists}
                  </span>
                </div>
                <div className="hitster_kaartje_revealed_text year">
                  {addedCard.track.releaseYear}
                </div>
                <div className="hitster_kaartje_revealed_text title">
                  <span className="truncate_text">{addedCard.track.name}</span>
                </div>
              </div>
              <div
                className="hitster_card_fly_label"
                style={{ color: addedCardOwner?.color }}
              >
                Added to {addedCard.playerName}'s timeline
              </div>
            </div>
          )}
          <div
            className="hitster_play_screen_buy_card_button"
            onClick={() =>
              hitsterContext.setIsBuyingCard(!hitsterContext.isBuyingCard)
            }
          >
            {hitsterContext.isBuyingCard ? <FaArrowLeft /> : <GiBuyCard />}
          </div>
          {hitsterContext.gamePhase === "revealed" && (
            <button
              type="button"
              className={`hitster_play_screen_coin_button ${
                hitsterContext.coinBonusAwarded ? "awarded" : ""
              }`}
              onClick={hitsterContext.awardCoinBonus}
              aria-pressed={hitsterContext.coinBonusAwarded}
              title={
                hitsterContext.coinBonusAwarded
                  ? "Click again to take the coin back"
                  : "Named the title and artist correctly"
              }
              aria-label={`Give ${hitsterContext.currentPlayer().name} a coin for naming title and artist`}
            >
              <FaCoins />
              <span className="hitster_play_screen_coin_button_label">
                {hitsterContext.coinBonusAwarded ? "−1" : "+1"}
              </span>
            </button>
          )}
          <div>
            {hitsterContext.currentTrack === null ? (
              <LoadingIndicator
                colors={{
                  mainColor: "#ED33B9",
                  secondairyColor: "grey",
                }}
                style={{ size: "18vw", thickness: "0.3vw" }}
                mobileStyle={{ size: "60vw", thickness: "1vw" }}
              />
            ) : (
              <HitsterKaartje
                playing={ctx.playing}
                currentTrack={hitsterContext.currentTrack}
                onPlayPause={onPlayPause}
                onLockIn={onLockIn}
                ableToHitster={ableToHitster}
                track={hitsterContext.currentTrack}
                tryingToHitster={currentHitsterAttempt !== null}
              />
            )}
          </div>
        </div>
        <Timeline
          // Remount per player so the indicators are rebuilt from that player's timeline.
          key={(addedCardOwner ?? hitsterContext.currentPlayer()).name}
          player={addedCardOwner ?? hitsterContext.currentPlayer()}
          readOnly={addedCardOwner !== null}
          ableToHitster={ableToHitster}
          onHitster={onHitster}
        />
      </div>
    </HitsterScreen>
  );
};

export default HitsterPlayScreen;
