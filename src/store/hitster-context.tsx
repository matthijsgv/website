import React, { useContext, useState, useEffect, useRef } from "react";
import SpotifyContext from "./spotify-context";
import { sanitizeSongName } from "../util/sanizeSongName";
import { joinMultipleArtists } from "../util/joinMultipleArtists";
import { pickRandomFromArray } from "../util/pickRandomFromArray";
import {
  GamePhase,
  gamePhases,
} from "../Components/HitsterComponents/GamePhases";
import {
  GameOverview,
  HitsterContextType,
  HitsterGuess,
  HitsterGuessedValue,
  HitsterProviderProps,
  HitsterTrack,
  PlayerColors,
  Playlist,
  RoundResult,
  CreatePlayer,
  HitsterStorage,
  PlaylistMetadata,
  PlaylistTrack,
  AddedCard,
} from "types/hitster-types";

import { SCREENS } from "../Components/HitsterComponents/HitsterScreens";

export const STARTING_COINS = 3;
export const STEAL_COST = 1;
export const CARD_PRICE = 5;

const HitsterContext = React.createContext<HitsterContextType | undefined>(
  undefined,
);

export const HitsterProvider = (props: HitsterProviderProps) => {
  const HITSTER_GAME_OVERVIEW_STORAGE = "hitster_game_overview";
  const [gameKey, setGameKey] = useState(0);
  const spotifyContext = useContext(SpotifyContext);

  const [currentScreen, setCurrentScreen] = useState<string>(
    SCREENS.CREATE_GAME,
  );

  const [gamePhase, setGamePhase] = useState<GamePhase>(gamePhases.PLAYING);

  const [hitsterGuesses, setHitsterGuesses] = useState<HitsterGuess[]>([]);
  const [lockedInGuess, setLockedInGuess] =
    useState<HitsterGuessedValue | null>(null);

  const [pendingRemoval, setPendingRemoval] = useState<string | null>(null);

  const [roundResult, setRoundResult] = useState<RoundResult | null>(null);

  const playerColors: PlayerColors = {
    pink: "#ED80E9",
    red: "#FF0000",
    orange: "#fc7303",
    yellow: "#FFCE1B",
    green: "#008000",
    lightBlue: "#0099CC",
    blue: "#330099",
    purple: "#990099",
  };

  const [gameOverview, setGameOverview] = useState<GameOverview | null>(null);
  const colors = ["#70D6FF", "#FF70A6", "#FF9770", "#FFD670", "#E9FF70"];

  const [isButyingCard, setIsBuyingCard] = useState<boolean>(false);
  const [coinBonusAwarded, setCoinBonusAwarded] = useState<boolean>(false);
  const [lastAddedCard, setLastAddedCard] = useState<AddedCard | null>(null);

  const changeCoins = (changes: Record<string, number>) => {
    setGameOverview((prev) => {
      if (prev === null) return null;
      return {
        ...prev,
        players: prev.players.map((player) =>
          changes[player.name]
            ? {
                ...player,
                coins: Math.max(0, player.coins + changes[player.name]),
              }
            : player,
        ),
      };
    });
  };
  const initializePlaylist = (playlist: PlaylistMetadata): Playlist => {
    return {
      id: playlist.id,
      name: playlist.name,
      loaded: false,
      tracks: [],
    };
  };

  const playlistsIds = [
    { id: "4cVibuAVfrfiwwZaHGpBzd", name: "Rock classics" },
    { id: "29GKgpSS4EYpJkrf913PFt", name: "60s hits" },
    { id: "7e6gKFwEXMF6uDQzmD9YXn", name: "70s" },
    { id: "0gqrnk12Q8OExuCeKyBRCq", name: "Legendary" },
    { id: "1DTzz7Nh2rJBnyFbjsH1Mh", name: "Top 2000" },
    { id: "0zFSvcgzpslkTia17jCgL7", name: "80s" },
    { id: "15sZyUgStYmvzm3QfdVDIp", name: "2000s" },
    { id: "4jxsupz77qca3c7ljBdx87", name: "90s" },
    { id: "5XALIurWS8TuF6kk8bj438", name: "2010s" },
    { id: "2WQxrq5bmHMlVuzvtwwywV", name: "Hitster" },
    { id: "6QrVkClF1eJSjb9FDfqtJ8", name: "Hitster rock" },
    { id: "7epfU4cGVZ1xHWQbQJl7km", name: "Greatest songs of all time" },
  ];

  const currentPlayer = () => {
    return gameOverview!.players[gameOverview!.currentPlayer];
  };

  const [playlists, setPlaylists] = useState<Playlist[]>(
    playlistsIds.map(initializePlaylist),
  );
  // Ref so consecutive picks within one async flow see already loaded playlists.
  const playlistTracksRef = useRef<Record<string, PlaylistTrack[]>>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [playedTracks, setPlayedTracks] = useState<string[]>([]);
  const [currentTrack, setCurrentTrack] = useState<HitsterTrack | null>(null);
  const [nextTrack, setNextTrack] = useState<HitsterTrack | null>(null);

  const [currentPendingHitster, setCurrentPendingHitster] =
    useState<HitsterGuessedValue | null>(null);

  useEffect(() => {
    const pickFirstSong = async () => {
      setNextTrack(await pickNextTrack(playedTracks));
    };

    if (spotifyContext.token !== null) {
      pickFirstSong();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spotifyContext.token]);

  useEffect(() => {
    if (gameOverview !== null && playedTracks.length > 0) {
      const toStore: HitsterStorage = {
        playedTracks: playedTracks,
        gameOverview: gameOverview,
        currentTrack: currentTrack,
      };
      localStorage.setItem(
        HITSTER_GAME_OVERVIEW_STORAGE,
        JSON.stringify(toStore),
      );
    }
  }, [playedTracks, gameOverview, currentTrack]);

  useEffect(() => {
    const storedGame = loadFromStorage();
    if (storedGame) {
      setCurrentScreen(SCREENS.CHOOSE);
    }
  }, []);

  const continuePreviousGame = () => {
    const storedGame = loadFromStorage();
    setPlayedTracks(storedGame!.playedTracks);
    setGameOverview({
      ...storedGame!.gameOverview,
      // Games saved before coins existed have no coin count yet.
      players: storedGame!.gameOverview.players.map((player) => ({
        ...player,
        coins: player.coins ?? STARTING_COINS,
      })),
    });
    if (storedGame!.currentTrack) {
      setCurrentTrack(storedGame!.currentTrack);
    }
    setCurrentScreen(SCREENS.PLAY_SCREEN);
  };

  const createNewGame = () => {
    setCurrentScreen(SCREENS.CREATE_GAME);
  };

  const loadFromStorage = (): HitsterStorage | null => {
    const fromStorage = localStorage.getItem(HITSTER_GAME_OVERVIEW_STORAGE);
    if (!fromStorage) {
      return null;
    }
    return JSON.parse(fromStorage);
  };

  const pickRandomPlaylist = () => {
    const randomPlaylist = pickRandomFromArray(playlists);
    console.log(randomPlaylist);
    return {
      idx: playlists.findIndex((pl) => pl.id === randomPlaylist.id),
      playlist: randomPlaylist,
    };
  };

  const loadTracksOfPlaylist = async (id: string): Promise<PlaylistTrack[]> => {
    if (playlistTracksRef.current[id]) return playlistTracksRef.current[id];

    setLoading(true);
    const items: any[] = await spotifyContext.getAllTracksFromPlaylist(id);
    const tracks: PlaylistTrack[] = items
      .map((item) => item.track)
      // Removed or local tracks come back as null / without id.
      .filter((track) => track && track.id)
      .map((track) => ({
        id: track.id,
        name: sanitizeSongName(track.name),
        artists: joinMultipleArtists(track.artists),
        primaryArtist: track.artists[0]?.name ?? "",
        albumYear: track.album?.release_date?.slice(0, 4) ?? null,
      }));

    playlistTracksRef.current[id] = tracks;
    setPlaylists((state) =>
      state.map((pl) => (pl.id === id ? { ...pl, tracks, loaded: true } : pl)),
    );
    return tracks;
  };

  // Earliest year of the same song by the same artist, so remasters and compilations don't win.
  const findReleaseYear = (track: PlaylistTrack): Promise<number | null> =>
    new Promise((resolve) => {
      spotifyContext.getTracksByTracknameAndArtist(
        track.name,
        track.primaryArtist,
        (res: any) => {
          const name = track.name.toLowerCase();
          const artist = track.primaryArtist.toLowerCase();
          const years: number[] = (res?.tracks?.items ?? [])
            .filter(
              (item: any) =>
                sanitizeSongName(item.name).toLowerCase() === name &&
                item.artists.some((a: any) => a.name.toLowerCase() === artist),
            )
            .map((item: any) => parseInt(item.album?.release_date?.slice(0, 4)))
            .filter((year: number) => !isNaN(year));

          const albumYear = parseInt(track.albumYear ?? "");
          if (!isNaN(albumYear)) years.push(albumYear);

          resolve(years.length ? Math.min(...years) : null);
        },
      );
    });

  const pickNextTrack = async (
    exclude: string[],
  ): Promise<HitsterTrack | null> => {
    const playlistOrder = [...playlistsIds].sort(() => Math.random() - 0.5);

    for (const playlist of playlistOrder) {
      const tracks = await loadTracksOfPlaylist(playlist.id);
      const candidates = tracks
        .filter((track) => !exclude.includes(track.id))
        .sort(() => Math.random() - 0.5)
        .slice(0, 5);

      for (const candidate of candidates) {
        const year = await findReleaseYear(candidate);
        if (year !== null) {
          setLoading(false);
          return {
            id: candidate.id,
            name: candidate.name,
            artists: candidate.artists,
            releaseYear: String(year),
            color: pickRandomFromArray(colors),
          };
        }
      }
    }

    setLoading(false);
    return null;
  };

  const setNextTrackToCurrentTrack = async () => {
    // Clear right away so a quick follow-up draw can't reuse the same prefetched card.
    setNextTrack(null);
    if (nextTrack === null) setCurrentTrack(null);

    const current = nextTrack ?? (await pickNextTrack(playedTracks));
    if (current === null) return;

    const played = [...playedTracks, current.id];
    setCurrentTrack(current);
    setPlayedTracks(played);
    setNextTrack(await pickNextTrack(played));
  };

  const assignPlayerToGuess = (player: string) => {
    if (currentPendingHitster === null) return;
    let curPlayer = gameOverview!.players.find((item) => item.name === player);
    if (!curPlayer || curPlayer.coins < STEAL_COST) return;
    changeCoins({ [player]: -STEAL_COST });
    setHitsterGuesses((prev) => [
      ...prev,
      {
        player: player,
        color: curPlayer.color,
        guess: currentPendingHitster,
      },
    ]);
    setCurrentPendingHitster(null);
    setGamePhase(gamePhases.LOCKED_IN);
  };

  const removeHitsterGuess = () => {
    if (pendingRemoval !== null) {
      changeCoins({ [pendingRemoval]: STEAL_COST });
    }
    setHitsterGuesses((prev) => {
      return [...prev].filter((item) => item.player !== pendingRemoval);
    });
    setPendingRemoval(null);
    setGamePhase(gamePhases.LOCKED_IN);
  };

  const checkIfRightAnswer = (
    answer: number,
    lowerBound: number,
    upperBound: number,
  ): boolean => {
    return answer >= lowerBound && answer <= upperBound;
  };

  useEffect(() => {
    const onReveal = () => {
      const answer = +currentTrack!.releaseYear;

      const playerCorrect = checkIfRightAnswer(
        answer,
        lockedInGuess!.lowerBound,
        lockedInGuess!.upperBound,
      );

      let hitstersCorrect: string[] = [];

      for (const hitsterGuess of hitsterGuesses) {
        if (
          checkIfRightAnswer(
            answer,
            hitsterGuess.guess.lowerBound,
            hitsterGuess.guess.upperBound,
          )
        ) {
          hitstersCorrect.push(hitsterGuess.player);
        }
      }

      setRoundResult({
        playerCorrect: playerCorrect,
        hitstersCorrect: hitstersCorrect,
      });
    };

    if (gamePhase === gamePhases.REVEALED) {
      onReveal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gamePhase]);

  const addCardToPlayer = (
    card: HitsterTrack,
    playerName: string | null,
    setNextPlayer: boolean,
  ) => {
    if (playerName !== null) {
      setLastAddedCard({ track: card, playerName, id: Date.now() });
    }
    setGameOverview((prev) => {
      if (prev === null) return null;
      const nextIndex = setNextPlayer
        ? (prev.currentPlayer + 1) % prev.players.length
        : prev.currentPlayer;
      if (playerName === null) {
        return {
          currentPlayer: nextIndex,
          players: prev.players,
        };
      }
      const updatedPlayers = prev.players.map((player) => {
        if (player.name !== playerName) return player;

        const updatedTimeline = [...player.timeline, card].sort(
          (a, b) => parseInt(a.releaseYear) - parseInt(b.releaseYear),
        );

        return {
          ...player,
          timeline: updatedTimeline,
        };
      });

      return {
        currentPlayer: nextIndex,
        players: updatedPlayers,
      };
    });
  };

  const startNewRound = () => {
    spotifyContext.pause();

    let whoGetsTheCard = roundResult!.playerCorrect
      ? currentPlayer().name
      : roundResult!.hitstersCorrect.length > 0
        ? roundResult!.hitstersCorrect[0]
        : null;

    addCardToPlayer(currentTrack!, whoGetsTheCard, true);

    // Correct stealers get their coin back, except the one who actually steals the card.
    const refunded = roundResult!.playerCorrect
      ? roundResult!.hitstersCorrect
      : roundResult!.hitstersCorrect.slice(1);
    changeCoins(Object.fromEntries(refunded.map((name) => [name, STEAL_COST])));

    setNextTrackToCurrentTrack();
    setGamePhase(gamePhases.PLAYING);
    setCurrentPendingHitster(null);
    setHitsterGuesses([]);
    setLockedInGuess(null);
    setCoinBonusAwarded(false);
    setGameKey((prev) => prev + 1);
  };

  const startGame = (players: CreatePlayer[]) => {
    setGameOverview({
      currentPlayer: 0,
      players: players.map((pl) => {
        return {
          ...pl,
          coins: STARTING_COINS,
          timeline: [],
        };
      }),
    });
    setCurrentScreen(SCREENS.PLAY_SCREEN);
  };

  const buyCard = (playerName: string) => {
    if (currentTrack === null) return;
    const buyer = gameOverview?.players.find((p) => p.name === playerName);
    if (!buyer || buyer.coins < CARD_PRICE) return;

    spotifyContext.pause();
    // Steals placed on the card being bought are cancelled, so refund them.
    const changes: Record<string, number> = Object.fromEntries(
      hitsterGuesses.map((g) => [g.player, STEAL_COST]),
    );
    changes[playerName] = (changes[playerName] ?? 0) - CARD_PRICE;
    changeCoins(changes);
    addCardToPlayer(currentTrack, playerName, false);
    setGamePhase(gamePhases.PLAYING);
    setCurrentPendingHitster(null);
    setHitsterGuesses([]);
    setLockedInGuess(null);
    setCoinBonusAwarded(false);
    setNextTrackToCurrentTrack();
    setIsBuyingCard(false);
    setGameKey((prev) => prev + 1);
  };

  // Current player earns a coin for naming title and artist, once per round; toggling undoes a misclick.
  const toggleCoinBonus = () => {
    changeCoins({ [currentPlayer().name]: coinBonusAwarded ? -1 : 1 });
    setCoinBonusAwarded(!coinBonusAwarded);
  };

  return (
    <HitsterContext.Provider
      value={{
        gameKey: gameKey,
        loading: loading,
        playlists: playlists,
        pickRandomPlaylist: pickRandomPlaylist,
        getNextTrack: setNextTrackToCurrentTrack,
        currentScreen: currentScreen,
        currentTrack: currentTrack,
        nextTrack: nextTrack,
        gameOverview: gameOverview,
        gamePhase: gamePhase,
        setGamePhase: setGamePhase,
        hitsterGuesses: hitsterGuesses,
        setHitsterGuesses: setHitsterGuesses,
        currentPlayer: currentPlayer,
        currentPendingHitster: currentPendingHitster,
        setCurrentPendingHitster: setCurrentPendingHitster,
        assignPlayerToGuess: assignPlayerToGuess,
        lockedInGuess: lockedInGuess,
        setLockedInGuess: setLockedInGuess,
        removeHitsterGuess: removeHitsterGuess,
        pendingRemoval: pendingRemoval,
        setPendingRemoval: setPendingRemoval,
        roundResult: roundResult,
        startNewRound: startNewRound,
        playerColors: playerColors,
        startGame: startGame,
        continuePreviousGame: continuePreviousGame,
        createNewGame: createNewGame,
        isBuyingCard: isButyingCard,
        setIsBuyingCard: setIsBuyingCard,
        buyCard: buyCard,
        coinBonusAwarded: coinBonusAwarded,
        awardCoinBonus: toggleCoinBonus,
        lastAddedCard: lastAddedCard,
        clearLastAddedCard: () => setLastAddedCard(null),
      }}
    >
      {props.children}
    </HitsterContext.Provider>
  );
};

export default HitsterContext;

export const useHitsterContext = (): HitsterContextType => {
  const context = useContext(HitsterContext);
  if (!context) {
    throw new Error("useHitsterContext must be used within a HitsterProvider");
  }
  return context;
};
