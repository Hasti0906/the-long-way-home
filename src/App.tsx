import { useEffect, useMemo, useState } from 'react';
import {
  applyAction,
  canAcquireCardNormally,
  canAcquireCardViaGoodLuck,
  canPlayEventNow,
  createGame,
  getPlayerActiveSymbols,
} from './engine/rules';
import { rankPlayers, STACK_CATEGORIES } from './engine/scoring';
import { chooseSmartBotAction } from './ai/smartBot';
import { AIDifficulty } from './ai/weights';
import { BasicSymbol, CardDefinition, GameAction, GameState, StackCategory, SymbolType } from './types/game';
import { AtmospherePetals } from './components/AtmospherePetals';
import { CVCard, CVCardStack } from './components/CVCard';
import { DiceTray } from './components/DiceTray';
import { CardInspectModal } from './components/CardInspectModal';
import { LifeGoalCard } from './components/LifeGoalCard';
import { OpponentSeat } from './components/OpponentSeat';
import {
  BuyChoiceModal,
  ChildhoodDraftModal,
  EventSymbolModal,
  GameOverModal,
  MisfortuneModal,
  SetupModal,
} from './components/TableOverlays';
import { BicycleIcon, SoundIcon, SYMBOL_META, SymbolIcon } from './components/Icons';
import { sfx } from './utils/sfx';

export function App() {
  const [showSetup, setShowSetup] = useState(true);
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('CLEVER');
  const [game, setGame] = useState<GameState>(() => createGame({ playerCount: 4 }));
  const [petalsOn, setPetalsOn] = useState(true);
  const [muted, setMuted] = useState(false);
  const [fastAI, setFastAI] = useState(false);
  const [secretRevealed, setSecretRevealed] = useState(false);
  const [inspectedCard, setInspectedCard] = useState<CardDefinition | null>(null);
  const [pendingBuySlot, setPendingBuySlot] = useState<number | null>(null);
  const [pendingBurstEvent, setPendingBurstEvent] = useState<CardDefinition | null>(null);

  // Proportional viewport auto-fit so 100% of the tabletop fits on screen with zero clipping
  const STAGE_W = 1440;
  const STAGE_H = 850;
  const [stageScale, setStageScale] = useState(1);

  useEffect(() => {
    const updateScale = () => {
      const pad = 16;
      const sx = (window.innerWidth - pad) / STAGE_W;
      const sy = (window.innerHeight - pad) / STAGE_H;
      setStageScale(Math.max(0.45, Math.min(1.15, Math.min(sx, sy))));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  const dispatch = (action: GameAction) => {
    setGame((prev) => applyAction(prev, action));
  };

  // Determine whose turn it is (accounting for Social Assistance queue!)
  const humanIndex = game.players.findIndex((p) => p.isHuman);
  const activeActorIndex =
    game.phase === 'SOCIAL_ASSISTANCE' && game.socialAssistanceQueue.length > 0
      ? game.socialAssistanceQueue[0]
      : game.currentPlayerIndex;
  const isHumanActing = activeActorIndex === humanIndex;
  const humanPlayer = game.players[humanIndex];

  // Automated AI step runner whenever an AI player is acting
  useEffect(() => {
    if (showSetup || game.phase === 'GAME_OVER' || isHumanActing) return;

    const delay = fastAI ? 150 : 420;
    const timer = window.setTimeout(() => {
      const aiAction = chooseSmartBotAction(game, aiDifficulty);
      if (aiAction.type === 'INITIAL_ROLL' || aiAction.type === 'REROLL_DICE') {
        sfx.playDiceRoll();
      } else if (aiAction.type === 'BUY_CARD' || aiAction.type === 'SOCIAL_ASSISTANCE_PICK') {
        sfx.playCardFlip();
      }
      setGame((prev) => applyAction(prev, aiAction));
    }, delay);

    return () => window.clearTimeout(timer);
  }, [game, showSetup, isHumanActing, fastAI, aiDifficulty]);

  // Clear die rolling animation flag cleanly after each roll
  useEffect(() => {
    if (!game.dice.some((d) => d.rolling)) return;
    const t = window.setTimeout(() => {
      setGame((prev) => ({
        ...prev,
        dice: prev.dice.map((d) => ({ ...d, rolling: false })),
      }));
    }, 370);
    return () => window.clearTimeout(t);
  }, [game.dice]);

  const humanPassiveSymbols = useMemo(() => getPlayerActiveSymbols(humanPlayer), [humanPlayer]);
  const rankings = useMemo(
    () => (game.phase === 'GAME_OVER' ? rankPlayers(game) : []),
    [game]
  );

  // Arrange AI opponents physically around WEST / NORTH / EAST seats
  const opponents = game.players
    .map((player, index) => ({ player, index }))
    .filter((entry) => !entry.player.isHuman);

  const westOpp = opponents.length >= 2 ? opponents[0] : null;
  const northOpp = opponents.length === 1 ? opponents[0] : opponents.length >= 2 ? opponents[1] : null;
  const eastOpp = opponents.length >= 3 ? opponents[2] : null;

  const activeDeckRemaining =
    game.currentAge === 'EARLY_ADULTHOOD'
      ? game.decks.EARLY_ADULTHOOD.length
      : game.currentAge === 'MIDDLE_AGE'
      ? game.decks.MIDDLE_AGE.length
      : game.decks.OLD_AGE.length;

  const ageDisplayLabel =
    game.currentAge === 'EARLY_ADULTHOOD'
      ? 'Early Age'
      : game.currentAge === 'MIDDLE_AGE'
      ? 'Middle Age'
      : 'Old Age';

  const handleStartNewGame = (playerCount: 2 | 3 | 4, difficulty: AIDifficulty) => {
    sfx.playCardFlip();
    setAiDifficulty(difficulty);
    setGame(createGame({ playerCount }));
    setShowSetup(false);
    setSecretRevealed(false);
    setPendingBuySlot(null);
    setPendingBurstEvent(null);
  };

  const handleMarketCardClick = (slotIndex: number, card: CardDefinition) => {
    // Social Assistance free pick
    if (game.phase === 'SOCIAL_ASSISTANCE' && isHumanActing) {
      sfx.playGoodLuckChime();
      dispatch({ type: 'SOCIAL_ASSISTANCE_PICK', slotIndex });
      return;
    }

    // Buying Phase — open buy choice if affordable!
    if (game.phase === 'BUYING' && isHumanActing) {
      const normal = canAcquireCardNormally(game, card);
      const free = canAcquireCardViaGoodLuck(game, card);
      if (normal || free) {
        sfx.playCardFlip();
        setPendingBuySlot(slotIndex);
        return;
      }
    }

    // Otherwise open Card Inspector
    sfx.playCardFlip();
    setInspectedCard(card);
  };

  const handleEventCardClick = (card: CardDefinition) => {
    if (isHumanActing && canPlayEventNow(game, card)) {
      const ab = card.abilities?.[0];
      if (ab?.type === 'EVENT_BURST_ANY') {
        setPendingBurstEvent(card);
        return;
      }
      sfx.playGoodLuckChime();
      dispatch({ type: 'PLAY_EVENT', cardId: card.id });
      return;
    }
    sfx.playCardFlip();
    setInspectedCard(card);
  };

  const toggleMute = () => {
    const next = !muted;
    sfx.muted = next;
    setMuted(next);
  };

  const pendingBuyCard =
    pendingBuySlot !== null ? game.market[pendingBuySlot] ?? null : null;

  const stackTilts = [-1.8, -0.7, 0.3, 1.1, 1.9];
  const latestLog = game.log[0];

  return (
    <div
      className="w-screen h-screen anime-desk-bg relative select-none overflow-hidden flex items-center justify-center"
      style={{ backgroundImage: "url('./assets/desk-bg.webp')" }}
    >
      {/* Visible Drifting Petals ABOVE the sunlit wooden desk */}
      <AtmospherePetals enabled={petalsOn} />

      {/* Top-Left Title & New Game */}
      <div className="absolute top-3 left-3.5 z-30 flex items-center gap-2">
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#fffefb]/90 backdrop-blur-sm border border-[#c7b399]/70 shadow-sm">
          <div className="w-6 h-6 rounded-md overflow-hidden border border-slate-200">
            <img src="./favicon.png" alt="The Long Way Home" className="w-full h-full object-cover" />
          </div>
          <span className="font-display font-bold text-sm tracking-wide text-slate-800">
            The Long Way Home
          </span>
          <span className="text-[10px] font-semibold text-slate-500">
            Rd {game.roundNumber} · {aiDifficulty}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowSetup(true)}
          className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#fffefb]/90 hover:bg-white border border-[#c7b399]/70 text-slate-700 shadow-sm transition cursor-pointer"
        >
          New Game
        </button>
      </div>

      {/* Top-Right Minimal Desk Controls */}
      <div className="absolute top-3 right-3.5 z-30 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setFastAI((v) => !v)}
          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border shadow-sm transition cursor-pointer ${
            fastAI
              ? 'bg-[#eff5fc] border-[#5B87BD] text-[#355a8a]'
              : 'bg-[#fffefb]/85 border-[#c7b399]/70 text-slate-600'
          }`}
        >
          AI {fastAI ? 'Fast' : 'Normal'}
        </button>
        <button
          type="button"
          onClick={() => setPetalsOn((v) => !v)}
          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border shadow-sm transition cursor-pointer ${
            petalsOn
              ? 'bg-[#f1edf9]/95 border-[#a89bc9] text-indigo-800'
              : 'bg-[#fffefb]/75 border-[#c7b399]/60 text-slate-600'
          }`}
        >
          Petals {petalsOn ? 'On' : 'Off'}
        </button>
        <button
          type="button"
          onClick={toggleMute}
          title={muted ? 'Unmute sounds' : 'Mute sounds'}
          className="p-1.5 rounded-full bg-[#fffefb]/90 hover:bg-white border border-[#c7b399]/70 text-slate-700 shadow-sm transition cursor-pointer"
        >
          <SoundIcon muted={muted} className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Proportionally Scaled 1440×850 Physical Tabletop Stage */}
      <div
        style={{
          width: `${STAGE_W}px`,
          height: `${STAGE_H}px`,
          transform: `scale(${stageScale})`,
          transformOrigin: 'center center',
        }}
        className="shrink-0 relative flex flex-col justify-between px-6 py-3"
      >
        {/* NORTH SEAT + Subtle Story Log Pill */}
        <div className="flex flex-col items-center gap-1.5 z-10 shrink-0">
          {northOpp && (
            <OpponentSeat
              player={northOpp.player}
              seat="NORTH"
              isActiveTurn={activeActorIndex === northOpp.index && game.phase !== 'GAME_OVER'}
              revealGoal={game.phase === 'GAME_OVER'}
            />
          )}
          {latestLog && (
            <div
              className={`px-3.5 py-1 rounded-full text-xs font-medium shadow-sm border max-w-2xl truncate ${
                latestLog.tone === 'good'
                  ? 'bg-amber-50/95 border-amber-300 text-amber-900'
                  : latestLog.tone === 'bad'
                  ? 'bg-rose-50/95 border-rose-300 text-rose-800'
                  : latestLog.tone === 'age'
                  ? 'bg-indigo-50/95 border-indigo-300 text-indigo-900 font-semibold'
                  : 'bg-[#fffefb]/92 border-[#d4c4ae] text-slate-700'
              }`}
            >
              {game.phase === 'SOCIAL_ASSISTANCE' && isHumanActing
                ? '★ Social Assistance! Click ANY card on the board to take it for FREE!'
                : latestLog.text}
            </div>
          )}
        </div>

        {/* MIDDLE TABLE AREA — West Opponent | Printed Folding Center Board + Dice Tray | East Opponent */}
        <div className="flex-1 min-h-0 flex items-center justify-between gap-4 my-1 z-10">
          <div className="flex items-center shrink-0 w-[132px] justify-center">
            {westOpp && (
              <OpponentSeat
                player={westOpp.player}
                seat="WEST"
                isActiveTurn={activeActorIndex === westOpp.index && game.phase !== 'GAME_OVER'}
                revealGoal={game.phase === 'GAME_OVER'}
              />
            )}
          </div>

          <div className="flex-1 flex items-center justify-center gap-4 min-w-0">
            {/* PRINTED FOLDING LIFE BOARD */}
            <div className="printed-board rounded-2xl px-4 py-3 text-slate-800 w-[872px] shrink-0">
              {/* Top Strip: Age Progress + Public Life Goals */}
              <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-indigo-900/12">
                <div className="flex items-center gap-1.5 text-[10.5px]">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold border border-emerald-300/70">
                    Childhood ✓
                  </span>
                  <span className="text-slate-400">→</span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      game.currentAge === 'EARLY_ADULTHOOD'
                        ? 'bg-[#5B87BD] text-white shadow-sm'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    Early {game.currentAge === 'EARLY_ADULTHOOD' ? `· ${game.decks.EARLY_ADULTHOOD.length}` : '✓'}
                  </span>
                  <span className="text-slate-400">→</span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      game.currentAge === 'MIDDLE_AGE'
                        ? 'bg-[#5B87BD] text-white shadow-sm'
                        : game.currentAge === 'OLD_AGE'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    Mid {game.currentAge === 'MIDDLE_AGE' ? `· ${game.decks.MIDDLE_AGE.length}` : game.currentAge === 'OLD_AGE' ? '✓' : ''}
                  </span>
                  <span className="text-slate-400">→</span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      game.currentAge === 'OLD_AGE'
                        ? 'bg-[#8F82B8] text-white shadow-sm'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    Old {game.currentAge === 'OLD_AGE' ? `· ${game.decks.OLD_AGE.length}` : ''}
                    {game.finalRoundTriggered ? ' (Final!)' : ''}
                  </span>
                </div>

                {/* Public Life Goal Cards */}
                <div className="flex items-center gap-1.5">
                  {game.publicGoals.map((goal) => (
                    <LifeGoalCard key={goal.id} goal={goal} size="sm" label="Public" />
                  ))}
                </div>
              </div>

              {/* Main Printed Board Row: Age Draw Deck + 5 Market Slots */}
              <div className="flex items-center justify-between gap-2 py-0.5">
                <div className="relative w-[108px] h-[160px] shrink-0 mr-1">
                  <div className="absolute top-2 left-2 w-full h-full rounded-xl bg-slate-300/80 border border-slate-400/50" />
                  <div className="absolute top-1 left-1 w-full h-full rounded-xl bg-slate-200/90 border border-slate-300/70" />
                  <div className="relative w-full h-full rounded-xl overflow-hidden border-2 border-[#faf7f2] shadow-md">
                    <img
                      src="./assets/cards/card-back.webp"
                      alt="Age Deck"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-800/85 via-slate-800/55 to-transparent px-1.5 py-2 text-center">
                      <div className="font-display text-[10px] font-bold text-white leading-tight">
                        {ageDisplayLabel}
                      </div>
                      <div className="text-[9px] text-slate-100/90">
                        {activeDeckRemaining} left
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {game.market.map((card, idx) => {
                    const isAffordable =
                      card !== null &&
                      isHumanActing &&
                      (game.phase === 'SOCIAL_ASSISTANCE' ||
                        (game.phase === 'BUYING' &&
                          (canAcquireCardNormally(game, card) ||
                            canAcquireCardViaGoodLuck(game, card))));

                    return (
                      <div
                        key={card ? card.id : `empty-${idx}`}
                        className="board-slot rounded-2xl p-1 relative flex flex-col items-center min-w-[144px] min-h-[214px] justify-between"
                      >
                        {card ? (
                          <CVCard
                            card={card}
                            size="md"
                            affordable={isAffordable}
                            onClick={() => handleMarketCardClick(idx, card)}
                          />
                        ) : (
                          <div className="w-[136px] h-[192px] rounded-xl flex items-center justify-center text-[10px] text-slate-400 italic">
                            Empty Slot
                          </div>
                        )}
                        <span
                          className={`mt-1 text-[9px] font-bold tracking-wider uppercase ${
                            idx === 0 ? 'text-rose-600' : 'text-indigo-900/45'
                          }`}
                        >
                          {idx === 0 ? 'I · Leaves Next' : ['I', 'II', 'III', 'IV', 'V'][idx]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* LIVE DICE TRAY */}
            <DiceTray
              state={game}
              isHumanTurn={isHumanActing}
              onInitialRoll={() => {
                sfx.playDiceRoll();
                dispatch({ type: 'INITIAL_ROLL' });
              }}
              onToggleLock={(dieId) => {
                const target = game.dice.find((d) => d.id === dieId);
                sfx.playLockClick(!(target?.locked ?? false));
                dispatch({ type: 'TOGGLE_DIE_LOCK', dieId });
              }}
              onReroll={() => {
                sfx.playDiceRoll();
                dispatch({ type: 'REROLL_DICE' });
              }}
              onFinishRolling={() => dispatch({ type: 'FINISH_ROLLING' })}
              onEndTurn={() => {
                sfx.playCardFlip();
                dispatch({ type: 'END_TURN' });
              }}
              onChangeDie={(dieId, newFace) => {
                sfx.playLockClick(true);
                dispatch({ type: 'USE_CHANGE_DIE', dieId, newFace });
              }}
              onConvertBadLuck={(dieId, newFace) => {
                sfx.playGoodLuckChime();
                dispatch({ type: 'USE_CONVERT_BAD_LUCK', dieId, newFace });
              }}
              onBorrowNeighbor={(symbol) => {
                sfx.playGoodLuckChime();
                dispatch({ type: 'USE_BORROW_NEIGHBOR_WORK', symbol });
              }}
            />
          </div>

          <div className="flex items-center shrink-0 w-[132px] justify-center">
            {eastOpp && (
              <OpponentSeat
                player={eastOpp.player}
                seat="EAST"
                isActiveTurn={activeActorIndex === eastOpp.index && game.phase !== 'GAME_OVER'}
                revealGoal={game.phase === 'GAME_OVER'}
              />
            )}
          </div>
        </div>

        {/* SOUTH SEAT (YOU!) — Personal Physical Play Area on the Sunlit Desk */}
        <div className="z-20 shrink-0 pt-1 flex items-end justify-between gap-4">
          {/* Left Side: Start Player Bicycle Token + Active Passive Token Chips */}
          <div className="flex flex-col items-center gap-2 pb-1 shrink-0 w-[148px]">
            {humanPlayer.hasStartToken && (
              <div
                title="You are the Start Player"
                className="w-11 h-11 rounded-full bg-gradient-to-br from-[#faf3e0] via-[#ecd7b2] to-[#d8ba8a] shadow-md border-2 border-white flex flex-col items-center justify-center text-slate-700"
              >
                <BicycleIcon className="w-5 h-5" />
                <span className="text-[7px] font-extrabold uppercase tracking-tight">1st</span>
              </div>
            )}

            <div className="rounded-2xl bg-[#faf7f2]/92 border border-white/85 px-2.5 py-2 w-full shadow-md">
              <div className="text-[9.5px] text-center font-semibold text-slate-600 mb-1.5">
                Active Tokens
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5 min-h-[28px]">
                {Object.keys(humanPassiveSymbols).length === 0 ? (
                  <span className="text-[10px] text-slate-400">None yet</span>
                ) : (
                  (Object.entries(humanPassiveSymbols) as [SymbolType, number][]).map(
                    ([sym, count]) => (
                      <span
                        key={sym}
                        title={`Permanent ${SYMBOL_META[sym].label} from active CV cards`}
                        className="w-7 h-7 rounded-full flex items-center justify-center border-2 shadow-sm relative"
                        style={{
                          background: SYMBOL_META[sym].bg,
                          color: SYMBOL_META[sym].color,
                          borderColor: SYMBOL_META[sym].border,
                        }}
                      >
                        <SymbolIcon symbol={sym} className="w-3.5 h-3.5" />
                        <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-slate-700 text-white text-[9px] font-bold flex items-center justify-center border border-white">
                          {count}
                        </span>
                      </span>
                    )
                  )
                )}
              </div>
            </div>
          </div>

          {/* Center: Your 5 Physical Card Stacks on the Desk */}
          <div className="flex-1 flex items-end justify-center gap-4 pb-1">
            {STACK_CATEGORIES.map((cat, idx) => (
              <CVCardStack
                key={cat}
                category={cat}
                cards={humanPlayer.stacks[cat]}
                tiltDeg={stackTilts[idx]}
                onInspect={(c) => {
                  sfx.playCardFlip();
                  setInspectedCard(c);
                }}
              />
            ))}
          </div>

          {/* Right: Event Hand + Wide Sealed Envelope Secret Life Goal */}
          <div className="flex items-end gap-3 pb-1 shrink-0">
            <div className="flex flex-col items-center">
              <div className="flex items-center -space-x-8">
                {humanPlayer.eventHand.length === 0 ? (
                  <div className="w-[116px] h-[164px] rounded-xl border border-dashed border-slate-500/35 bg-[#fffefb]/35 flex items-center justify-center text-[10px] text-slate-600 text-center px-2">
                    No Events in Hand
                  </div>
                ) : (
                  humanPlayer.eventHand.map((ev, i) => {
                    const playable = isHumanActing && canPlayEventNow(game, ev);
                    return (
                      <CVCard
                        key={ev.id}
                        card={ev}
                        size="sm"
                        affordable={playable}
                        tiltDeg={i * 4 - 2}
                        onClick={() => handleEventCardClick(ev)}
                      />
                    );
                  })
                )}
              </div>
              <span className="mt-1 px-2 py-0.5 rounded-full bg-[#faf7f2]/90 text-[10px] font-semibold text-slate-700 shadow-sm">
                Event Hand ({humanPlayer.eventHand.length})
              </span>
            </div>

            <div className="flex flex-col items-center">
              <LifeGoalCard
                goal={humanPlayer.secretGoal}
                size="md"
                label={secretRevealed ? 'Secret Goal' : 'Secret Goal · Peek'}
                faceDown={!secretRevealed}
                onClick={() => {
                  sfx.playCardFlip();
                  setSecretRevealed((v) => !v);
                }}
              />
              <span className="mt-1 px-2 py-0.5 rounded-full bg-[#faf7f2]/90 text-[10px] font-semibold text-slate-700 shadow-sm">
                {secretRevealed ? 'Click to Hide' : 'Your Secret Goal'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Overlays & Modals */}
      {showSetup && <SetupModal onStart={handleStartNewGame} />}
      {!showSetup && (
        <ChildhoodDraftModal
          state={game}
          onPick={(cardId) => {
            sfx.playCardFlip();
            dispatch({ type: 'DRAFT_PICK', cardId });
          }}
        />
      )}
      {pendingBuyCard && pendingBuySlot !== null && (
        <BuyChoiceModal
          card={pendingBuyCard}
          canNormal={canAcquireCardNormally(game, pendingBuyCard)}
          canGoodLuckFree={canAcquireCardViaGoodLuck(game, pendingBuyCard)}
          hasExistingStack={
            pendingBuyCard.category !== 'EVENT' &&
            humanPlayer.stacks[pendingBuyCard.category as StackCategory].length > 0
          }
          onConfirm={(placement, useGoodLuckFree) => {
            if (useGoodLuckFree) sfx.playGoodLuckChime();
            else sfx.playCardFlip();
            dispatch({
              type: 'BUY_CARD',
              slotIndex: pendingBuySlot,
              placement,
              useGoodLuckFree,
            });
            setPendingBuySlot(null);
          }}
          onInspect={() => {
            setInspectedCard(pendingBuyCard);
            setPendingBuySlot(null);
          }}
          onCancel={() => setPendingBuySlot(null)}
        />
      )}
      <MisfortuneModal
        state={game}
        onShield={(cardId) => {
          sfx.playGoodLuckChime();
          dispatch({ type: 'RESOLVE_MISFORTUNE_SHIELD', cardId });
        }}
        onDiscard={(category) => {
          sfx.playBadLuckWarn();
          dispatch({ type: 'RESOLVE_MISFORTUNE_DISCARD', category });
        }}
        onNone={() => dispatch({ type: 'RESOLVE_MISFORTUNE_NONE' })}
      />
      <EventSymbolModal
        card={pendingBurstEvent}
        onChoose={(sym: BasicSymbol) => {
          if (!pendingBurstEvent) return;
          sfx.playGoodLuckChime();
          dispatch({ type: 'PLAY_EVENT', cardId: pendingBurstEvent.id, chosenSymbol: sym });
          setPendingBurstEvent(null);
        }}
        onCancel={() => setPendingBurstEvent(null)}
      />
      {game.phase === 'GAME_OVER' && (
        <GameOverModal rankings={rankings} onPlayAgain={() => setShowSetup(true)} />
      )}
      <CardInspectModal card={inspectedCard} onClose={() => setInspectedCard(null)} />
    </div>
  );
}

export default App;
