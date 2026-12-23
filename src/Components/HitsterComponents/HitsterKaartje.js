import ReactDOM from "react-dom";
import React, { useEffect, useRef, useState } from "react";
import { FaPause, FaPlay, FaEye, FaTrash, FaXmark } from "react-icons/fa6";
import "../../style/Components/HitsterComponents/HitsterKaartje.css";
import { BsMusicNote, BsMusicNoteBeamed } from "react-icons/bs";
import { FaLock, FaCoins } from "react-icons/fa";
import {
  useHitsterContext,
  CARD_PRICE,
  STEAL_COST,
} from "../../store/hitster-context";

import { TbUserFilled } from "react-icons/tb";
import tinycolor from "tinycolor2";
import { gamePhases } from "./GamePhases";
import { useScreenWidth } from "util/useScreenWidth";
import { GiBuyCard } from "react-icons/gi";


const HitsterKaartje = (props) => {
  const hitsterContext = useHitsterContext();

  return props.inTimeline ? (
    <HitsterKaartjeTimeline track={props.track} justAdded={props.justAdded} />
  ) : (
    <>
      {hitsterContext.isBuyingCard ? (
        <HitsterKaartjeBuyCard />
      ) : (
        <>
          {hitsterContext.gamePhase === gamePhases.READY_TO_LOCK_IN && (
            <HitsterKaartjeLockIn onLockIn={props.onLockIn} />
          )}
          {hitsterContext.gamePhase === gamePhases.LOCKED_IN && (
            <HitsterKaartjeHitster />
          )}
          {hitsterContext.gamePhase === gamePhases.TRYING_TO_HITSTER && (
            <HitsterKaartjePlayers />
          )}
          {hitsterContext.gamePhase === gamePhases.REMOVING_HITSTER && (
            <HitsterKaartjeRemoveHitster />
          )}
          {hitsterContext.gamePhase === gamePhases.PLAYING && (
            <HitsterKaartjeSongPlayer
              playing={props.playing}
              onPlayPause={props.onPlayPause}
              onReveal={props.revealCard}
            />
          )}
          {hitsterContext.gamePhase === gamePhases.REVEALED && (
            <div className="kaartje_flip_container">
              <div className="kaartje_flip_inner">
                <div className="kaartje_flip_face back" aria-hidden="true">
                  <HitsterKaartjeBack />
                </div>
                <div className="kaartje_flip_face front">
                  <HitsterKaartjeRevealed track={props.track} />
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
};

const HitsterKaartjeBuyCard = (props) => {
  const hitsterContext = useHitsterContext();
  const [selectedPlayer, setSelectedPlayer] = useState(null);

  const playersToFilter = [];

  const onSelectPlayer = (player) => {
    console.log("Selected player:", player);
    setSelectedPlayer(player);
  };

  useEffect(() => {
    console.log("Selected player changed:", selectedPlayer);
  }, [selectedPlayer]);
  return (
    <HitsterKaartjeBack {...props}>
      <div className="hitster_kaartje_player_list_outer">
        {selectedPlayer === null && (
          <>
            Who wants to buy a card for {CARD_PRICE} coins?
            <HitsterKaartjePlayerList
              playersToFilter={playersToFilter}
              minCoins={CARD_PRICE}
              emptyMessage={`Nobody has ${CARD_PRICE} coins yet`}
              onSelectPlayer={onSelectPlayer}
            />
          </>
        )}
        {selectedPlayer !== null && (
          <HitsterKaartjePrompt
            icon={GiBuyCard}
            title={`Buy this card, ${selectedPlayer.name}?`}
            description={`Costs ${CARD_PRICE} coins. The card goes straight into your timeline.`}
          >
            <HitsterKaartjeButton
              icon={GiBuyCard}
              label="Buy"
              onClick={() => hitsterContext.buyCard(selectedPlayer.name)}
            />
            <HitsterKaartjeButton
              icon={FaXmark}
              label="Cancel"
              variant="secondary"
              onClick={() => setSelectedPlayer(null)}
            />
          </HitsterKaartjePrompt>
        )}
      </div>
    </HitsterKaartjeBack>
  );
};

const HitsterKaartjeRemoveHitster = (props) => {
  const hitsterContext = useHitsterContext();

  return (
    <HitsterKaartjeBack {...props}>
      <HitsterKaartjePrompt
        icon={FaTrash}
        title={`Remove ${hitsterContext.pendingRemoval}'s steal?`}
        description="Their coin will be refunded."
      >
        <HitsterKaartjeButton
          icon={FaTrash}
          label="Remove"
          onClick={() => hitsterContext.removeHitsterGuess()}
        />
        <HitsterKaartjeButton
          icon={FaXmark}
          label="Keep"
          variant="secondary"
          onClick={() => hitsterContext.setGamePhase(gamePhases.LOCKED_IN)}
        />
      </HitsterKaartjePrompt>
    </HitsterKaartjeBack>
  );
};

const HitsterKaartjeLockIn = (props) => {
  const hitsterContext = useHitsterContext();

  return (
    <HitsterKaartjeBack {...props}>
      <HitsterKaartjePrompt
        icon={FaLock}
        title="Lock in your guess?"
        description="After locking in, the other players get a chance to steal."
      >
        <HitsterKaartjeButton
          icon={FaLock}
          label="Lock in"
          onClick={() => hitsterContext.setGamePhase(gamePhases.LOCKED_IN)}
        />
      </HitsterKaartjePrompt>
    </HitsterKaartjeBack>
  );
};

const HitsterKaartjePrompt = ({ icon: Icon, title, description, children }) => (
  <div className="kaartje_prompt">
    {Icon && <Icon className="kaartje_prompt_icon" aria-hidden="true" />}
    <div className="kaartje_prompt_title">{title}</div>
    {description && (
      <div className="kaartje_prompt_description">{description}</div>
    )}
    <div className="kaartje_prompt_actions">{children}</div>
  </div>
);

const HitsterKaartjeButton = ({
  icon: Icon,
  label,
  onClick,
  variant = "primary",
}) => (
  <button
    type="button"
    className={`kaartje_action ${variant}`}
    onClick={onClick}
  >
    <Icon className="kaartje_action_icon" aria-hidden="true" />
    <span>{label}</span>
  </button>
);

const HitsterKaartjeHitster = (props) => {
  const hitsterContext = useHitsterContext();
  return (
    <HitsterKaartjeBack {...props}>
      <HitsterKaartjePrompt
        icon={FaEye}
        title="Steal or reveal"
        description="Other players can steal by tapping an open spot on the timeline."
      >
        <HitsterKaartjeButton
          icon={FaEye}
          label="Reveal"
          onClick={() => hitsterContext.setGamePhase(gamePhases.REVEALED)}
        />
      </HitsterKaartjePrompt>
    </HitsterKaartjeBack>
  );
};

const HitsterKaartjeRevealed = (props) => {
  const hitsterContext = useHitsterContext();
  return (
    <div
      className="hitster_kaartje_outer revealed"
      style={{ backgroundColor: props.track.color }}
      onClick={() => hitsterContext.startNewRound()}
    >
      <div className="hitster_kaartje_revealed_text artist">
        <span className="truncate_text">{props.track.artists}</span>
      </div>
      <div className="hitster_kaartje_revealed_text year">
        {props.track.releaseYear}
      </div>
      <div className="hitster_kaartje_revealed_text title">
        <span className="truncate_text">{props.track.name}</span>
      </div>
    </div>
  );
};

const HitsterKaartjeTimeline = (props) => {
  return (
    <div
      className={`hitster_kaartje_outer in_timeline ${
        props.justAdded ? "just_added" : ""
      }`}
      style={{ backgroundColor: props.track.color }}
    >
      <div className="hitster_kaartje_revealed_text in_timeline artist ">
        <span className="truncate_text">{props.track.artists}</span>
      </div>
      <div className="hitster_kaartje_revealed_text in_timeline year">
        {props.track.releaseYear}
      </div>
      <div className="hitster_kaartje_revealed_text in_timeline title">
        <span className="truncate_text">{props.track.name}</span>
      </div>
    </div>
  );
};

const HitsterKaartjeBack = (props) => {
  return (
    <div className="hitster_kaartje_outer back">
      <div className="hitster_kaartje_logo">BANGSTER</div>
      <div className="hitster_kaartje_content">{props.children}</div>
    </div>
  );
};

const HitsterKaartjeSongPlayer = (props) => {
  return (
    <HitsterKaartjeBack {...props}>
      <SpeakerPlayButton
        playing={props.playing}
        onPlayPause={props.onPlayPause}
      />
    </HitsterKaartjeBack>
  );
};

const HitsterKaartjePlayerList = (props) => {
  const hitsterContext = useHitsterContext();

  const effectivePlayers = hitsterContext.gameOverview.players.filter(
    (pl) =>
      !props.playersToFilter.includes(pl.name) &&
      pl.coins >= (props.minCoins ?? 0)
  );

  if (effectivePlayers.length === 0 && props.emptyMessage) {
    return (
      <div className="hitster_kaartje_player_list_empty">
        {props.emptyMessage}
      </div>
    );
  }

  return (
    <div className="hitster_kaartje_player_list">
      {effectivePlayers.map((player, index) => {
        // @ts-ignore
        return (
          <div
            key={index}
            className="hitster_kaartje_player"
            style={{
              color: player.color,
              textShadow:
                "0px 0px 0.1vw " + tinycolor(player.color).lighten(20),
            }}
            onClick={() => props.onSelectPlayer(player)}
          >
            <TbUserFilled />
            <div className="hitster_kaartje_player_name">{player.name}</div>
            <div className="hitster_kaartje_player_coins">
              <FaCoins /> {player.coins}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const HitsterKaartjePlayers = (props) => {
  const hitsterContext = useHitsterContext();

  let currentPlayer = hitsterContext.currentPlayer();
  const playersToFilter = [
    currentPlayer.name,
    ...hitsterContext.hitsterGuesses.map((g) => g.player),
  ];

  const onSelectPlayer = (player) =>
    hitsterContext.assignPlayerToGuess(player.name);
  return (
    <HitsterKaartjeBack {...props}>
      <div className="hitster_kaartje_player_list_outer">
        Who is trying to hitster? ({STEAL_COST} coin)
        <HitsterKaartjePlayerList
          playersToFilter={playersToFilter}
          minCoins={STEAL_COST}
          emptyMessage="Nobody else has a coin left"
          onSelectPlayer={onSelectPlayer}
        />
        <HitsterKaartjeButton
          icon={FaXmark}
          label="Cancel"
          variant="secondary"
          onClick={() => {
            hitsterContext.setCurrentPendingHitster(null);
            hitsterContext.setGamePhase(gamePhases.LOCKED_IN);
          }}
        />
      </div>
    </HitsterKaartjeBack>
  );
};

const SpeakerPlayButton = (props) => {
  const noteContainerRef = useRef(null);
  const screenWidth = useScreenWidth();

  useEffect(() => {
    if (!props.playing) return;

    const container = noteContainerRef.current;

    const interval = setInterval(() => {
      const note = document.createElement("span");
      note.className = "note_floating";
      // note.textContent = Math.random() > 0.5 ? "🎵" : "🎶";

      // Starting near center
      note.style.left = "50%";
      note.style.top = "50%";

      // Random direction
      const angle = Math.random() * 2 * Math.PI;
      const distance =
        screenWidth > 600 ? Math.random() * 10 + 6 : Math.random() * 22 + 15; // vw
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;

      const scale = Math.random() * 0.5 + 0.75;
      const rotate = Math.random() * 40 - 20;
      const duration = Math.random() * 1 + 2; // 2s–3s

      note.style.setProperty("--dx", `${dx}vw`);
      note.style.setProperty("--dy", `${dy}vw`);
      note.style.setProperty("--rotate", `${rotate}deg`);
      note.style.setProperty("--scale", scale.toString());
      note.style.animationDuration = `${duration}s`;

      container.appendChild(note);

      const Icon = Math.random() < 0.5 ? BsMusicNote : BsMusicNoteBeamed;

      ReactDOM.render(<Icon className="note_icon" />, note);

      setTimeout(() => note.remove(), duration * 1000);
    }, 400);

    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.playing]);

  return (
    <div
      className="speaker_play_button_outer"
      onClick={() => props.onPlayPause()}
    >
      <div ref={noteContainerRef} className="floating_notes_random" />
      <div className="speaker_play_button_inner1">
        <div className="speaker_play_button_inner2">
          <div
            className={`speaker_play_button_inner3 ${
              props.playing ? "pulsing" : ""
            }`}
          >
            <div className="speaker_play_button_inner4">
              <div className="speaker_play_button_inner5">
                {props.playing ? <FaPause /> : <FaPlay />}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HitsterKaartje;
