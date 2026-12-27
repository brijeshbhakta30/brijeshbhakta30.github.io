import type { ScrumPokerElements } from './dom';

import { CARD_ORDER } from './constants';
import { incrementDebugCounter } from './debug';
import {
  activePlayers,
  type Player,
  presenceFor,
  type PresenceState,
  type RoomState,
  timerSecondsLeft,
  votingStatusFor,
  votingStatusLabel,
} from './state';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

export const showToast = (
  elements: ScrumPokerElements,
  message: string,
  previousTimer: ReturnType<typeof setInterval> | undefined,
) => {
  elements.toast.textContent = message;
  elements.toast.classList.remove('translate-y-3', 'opacity-0');
  globalThis.clearTimeout(previousTimer);
  return globalThis.setTimeout(
    () => elements.toast.classList.add('translate-y-3', 'opacity-0'),
    2600,
  );
};

export const showError = (elements: ScrumPokerElements, message: string) => {
  elements.errorBox.textContent = message;
  elements.errorBox.classList.remove('hidden');
  elements.setup.classList.remove('hidden');
  elements.roomView.classList.add('hidden');
};

export const setConnection = (
  elements: ScrumPokerElements,
  label: string,
  status: ConnectionStatus,
) => {
  elements.connectionLabel.lastChild!.textContent = ` ${label}`;
  elements.connectionDot.className = `size-2 rounded-full ${status === 'connected' ? 'bg-emerald-600' : (status === 'connecting' ? 'bg-amber-500 animate-pulse' : 'bg-red-500')}`;
};

// Rewriting identical text still fires live-region and mutation updates.
const setText = (element: HTMLElement, text: string) => {
  if (element.textContent !== text) element.textContent = text;
};

export const updateTimerDisplay = (
  elements: ScrumPokerElements,
  state: RoomState,
) => {
  const secondsLeft = timerSecondsLeft(state);
  setText(
    elements.timerDisplay,
    `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`,
  );
  const running = state.timerEndsAt !== null;
  elements.timerDisplay.classList.toggle('is-running', running);
  elements.timerDisplay.classList.toggle(
    'is-urgent',
    running && secondsLeft <= 10,
  );
};

const escapeHtml = (value: string) => {
  const element = document.createElement('span');
  element.textContent = value;
  return element.innerHTML;
};

const compareVoteValues = (first: string, second: string) => {
  const firstNumber = Number(first);
  const secondNumber = Number(second);
  const firstIsNumeric = Number.isFinite(firstNumber);
  const secondIsNumeric = Number.isFinite(secondNumber);
  if (firstIsNumeric && secondIsNumeric && firstNumber !== secondNumber)
    return firstNumber - secondNumber;
  if (firstIsNumeric !== secondIsNumeric) return firstIsNumeric ? -1 : 1;
  const firstOrder = CARD_ORDER.indexOf(first);
  const secondOrder = CARD_ORDER.indexOf(second);
  if (firstOrder !== secondOrder) return firstOrder - secondOrder;
  return first.localeCompare(second, undefined, { sensitivity: 'base' });
};

const numericVotes = (players: Player[], state: RoomState) =>
  players
    .map((player) =>
      player.voteRoundId === state.roundId ? player.vote : null,
    )
    .filter(
      (vote): vote is string => vote !== null && Number.isFinite(Number(vote)),
    )
    .map(Number);

const renderStatistics = (
  elements: ScrumPokerElements,
  state: RoomState,
  players: Player[],
  animateReveal: boolean,
) => {
  elements.statistics.classList.toggle('hidden', !state.revealed);
  if (animateReveal) elements.statistics.classList.add('is-entering');
  if (!state.revealed) {
    elements.statistics.classList.remove('is-entering');
    return;
  }
  const numbers = numericVotes(players, state);
  elements.statLow.textContent = numbers.length > 0
    ? String(Math.min(...numbers))
    : '—';
  elements.statHigh.textContent = numbers.length > 0
    ? String(Math.max(...numbers))
    : '—';
  const votes = players
    .map((player) =>
      player.voteRoundId === state.roundId ? player.vote : null,
    )
    .filter((vote): vote is string => vote !== null);
  const consensus = votes.length > 1 && new Set(votes).size === 1;
  elements.consensusLabel.textContent = consensus
    ? `Consensus reached at ${votes[0]}.`
    : votes.length > 1
      ? 'There is a spread—talk through the assumptions.'
      // eslint-disable-next-line unicorn/no-nested-ternary
      : votes.length === 1
        ? 'One estimate received.'
        : 'No estimates received.';
  const counts = new Map<string, number>();
  for (const vote of votes) counts.set(vote, (counts.get(vote) ?? 0) + 1);
  const orderedVotes = [...counts.keys()].toSorted(compareVoteValues);
  const highestCount = counts.size > 0 ? Math.max(...counts.values()) : 0;
  elements.statMostVoted.textContent =
    orderedVotes
      .filter((vote) => counts.get(vote) === highestCount)
      .join(' / ') || '—';
  elements.distribution.innerHTML = orderedVotes
    .map((card) => {
      const count = counts.get(card)!;
      const width = votes.length > 0 ? (count / votes.length) * 100 : 0;
      return `<div class="grid grid-cols-[24px_1fr_20px] items-center gap-2 text-sm"><span class="truncate font-mono" title="${escapeHtml(card)}">${escapeHtml(card)}</span><span class="h-1 bg-rule"><span class="block h-full bg-accent" style="width:${width}%"></span></span><span class="text-right text-muted">${count}</span></div>`;
    })
    .join('');
};

const queueResultFocus = (
  elements: ScrumPokerElements,
  firstRevealRender: boolean,
  focusResultAfterReveal: boolean,
) => {
  if (!firstRevealRender || !focusResultAfterReveal)
    return focusResultAfterReveal;
  requestAnimationFrame(() => {
    const bounds = elements.statistics.getBoundingClientRect();
    if (bounds.top >= 0 && bounds.bottom <= window.innerHeight) return;
    elements.statistics.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
      block: 'center',
    });
  });
  return false;
};

let revealAnimationSequence = 0;
const renderedPlayersGridHtml = new WeakMap<HTMLElement, string>();
const REVEAL_ANIMATION_CLEANUP_MS = 820;

const clearRevealAnimationClasses = (elements: ScrumPokerElements) => {
  revealAnimationSequence++;
  elements.statistics.classList.remove('is-entering');
  for (const card of elements.playersGrid.querySelectorAll(
    '.scrum-player-card.is-reveal-entering',
  ))
    card.classList.remove('is-reveal-entering');
};

const scheduleRevealAnimationCleanup = (
  elements: ScrumPokerElements,
  animateReveal: boolean,
) => {
  if (!animateReveal) return;
  const sequence = ++revealAnimationSequence;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    incrementDebugCounter('revealTransitionsAnimated');
  globalThis.setTimeout(() => {
    if (sequence !== revealAnimationSequence) return;
    clearRevealAnimationClasses(elements);
  }, REVEAL_ANIMATION_CLEANUP_MS);
};

export const renderScrumPoker = ({
  elements,
  state,
  localPlayerId,
  localVote,
  previouslyRevealed,
  revealAnimationActive,
  focusResultAfterReveal,
  hasOpenConnection,
}: {
  elements: ScrumPokerElements;
  state: RoomState;
  localPlayerId: string;
  localVote: string | null;
  previouslyRevealed: boolean;
  revealAnimationActive: boolean;
  focusResultAfterReveal: boolean;
  hasOpenConnection: (player: Player) => boolean;
}) => {
  const players = activePlayers(state);
  const voted = players.filter(
    (player) => player.voteRoundId === state.roundId && player.hasVoted,
  ).length;
  const total = players.length;
  const firstRevealRender = state.revealed && !previouslyRevealed;
  const animateReveal = firstRevealRender && revealAnimationActive;
  const playerPresence = (player: Player): PresenceState =>
    presenceFor(player, Date.now(), hasOpenConnection(player));
  const compareRevealedPlayers = (first: Player, second: Player) => {
    const firstVote = first.voteRoundId === state.roundId ? first.vote : null;
    const secondVote =
      second.voteRoundId === state.roundId ? second.vote : null;
    if (firstVote === null)
      return secondVote === null ? first.name.localeCompare(second.name) : 1;
    if (secondVote === null) return -1;
    return (
      compareVoteValues(firstVote, secondVote) ||
      first.name.localeCompare(second.name, undefined, {
        sensitivity: 'base',
      }) ||
      first.id.localeCompare(second.id)
    );
  };
  const displayedPlayers = state.revealed
    ? players.toSorted(compareRevealedPlayers)
    : players;

  elements.roundLabel.textContent = `Round ${state.round}`;
  let roundStatus = `${voted} of ${total} voted`;
  if (state.revealed) roundStatus = 'The cards are on the table';
  else if (voted === total && total > 0) roundStatus = 'Everyone has voted';
  setText(elements.roundStatus, roundStatus);
  elements.timerInput.value = String(state.timerDuration);
  elements.timerInput.disabled = state.revealed;
  elements.autoRevealInput.checked = state.autoReveal;
  elements.autoRevealInput.disabled = state.revealed;
  elements.startTimerButton.textContent =
    state.timerEndsAt === null ? 'Start timer' : 'Restart timer';
  elements.startTimerButton.disabled = state.revealed;
  elements.stopTimerButton.classList.toggle(
    'hidden',
    state.timerEndsAt === null || state.revealed,
  );
  elements.revealButton.disabled = state.revealed || voted === 0;
  elements.revealButton.textContent = state.revealed
    ? 'Votes revealed'
    : 'Reveal votes';
  elements.playersGrid.classList.toggle('is-revealed', state.revealed);
  if (!state.revealed) clearRevealAnimationClasses(elements);
  const playersGridContentKey = displayedPlayers
    .map((player, index) => {
      const hasVoted = player.voteRoundId === state.roundId && player.hasVoted;
      const angle = `${(index / Math.max(total, 1)) * Math.PI * 2 - Math.PI / 2}rad`;
      const throwAngle =
        (index / Math.max(displayedPlayers.length, 1)) * Math.PI * 2 -
        Math.PI / 2;
      const cardValue =
        state.revealed && player.voteRoundId === state.roundId && player.vote
          ? player.vote
          : '•';
      const previousVote =
        state.revealed && hasVoted && player.previousVote !== player.vote
          ? player.previousVote
          : null;
      const isCurrentPlayer = player.id === localPlayerId;
      return [
        state.revealed,
        player.id,
        player.name,
        hasVoted,
        cardValue,
        previousVote,
        isCurrentPlayer,
        angle,
        throwAngle,
      ].join(':');
    })
    .join('|');
  if (
    renderedPlayersGridHtml.get(elements.playersGrid) !== playersGridContentKey
  ) {
    elements.playersGrid.innerHTML = displayedPlayers
      .map((player, index) => {
        const hasVoted =
          player.voteRoundId === state.roundId && player.hasVoted;
        const angle = `${(index / Math.max(total, 1)) * Math.PI * 2 - Math.PI / 2}rad`;
        const throwAngle =
          (index / Math.max(displayedPlayers.length, 1)) * Math.PI * 2 -
          Math.PI / 2;
        const cardValue =
          state.revealed && player.voteRoundId === state.roundId && player.vote
            ? player.vote
            : '•';
        const previousVote =
          state.revealed && hasVoted && player.previousVote !== player.vote
            ? player.previousVote
            : null;
        const isCurrentPlayer = player.id === localPlayerId;
      return `<article class="scrum-player" style="--angle:${angle};--throw-x:${Math.cos(throwAngle) * 210}px;--throw-y:${Math.sin(throwAngle) * 150}px">
        <div class="scrum-player-card ${hasVoted ? 'is-voted' : ''} ${state.revealed && hasVoted ? 'is-revealed' : ''} ${animateReveal && hasVoted ? 'is-reveal-entering' : ''}">
          ${escapeHtml(cardValue)}
          ${previousVote === null ? '' : `<span class="scrum-player-previous">was ${escapeHtml(previousVote)}</span>`}
        </div>
        <strong class="scrum-player-name ${isCurrentPlayer ? 'text-accent' : ''}">
          ${escapeHtml(player.name)}
        </strong>
        </article>`;
      })
      .join('');
    renderedPlayersGridHtml.set(elements.playersGrid, playersGridContentKey);
  }
  elements.participantList.innerHTML = players
    .map((player) => {
      const status = votingStatusFor(player, state, playerPresence(player));
      return `<li class="flex items-center justify-between gap-3"><span class="min-w-0 truncate">${escapeHtml(player.name)}${player.id === localPlayerId ? ' (you)' : ''}</span><span class="shrink-0 font-mono text-[0.75rem] tracking-[0.04em] text-muted uppercase">${votingStatusLabel(status)}</span></li>`;
    })
    .join('');
  for (const button of elements.cardButtons) {
    button.setAttribute(
      'aria-pressed',
      // eslint-disable-next-line sonarjs/different-types-comparison
      String(button.dataset.card === localVote),
    );
  }
  elements.cardHint.textContent = state.revealed
    ? 'Choose again to update'
    : 'Tap again to clear';
  renderStatistics(elements, state, players, animateReveal);
  updateTimerDisplay(elements, state);
  scheduleRevealAnimationCleanup(elements, animateReveal);

  return {
    previouslyRevealed: state.revealed,
    focusResultAfterReveal: queueResultFocus(
      elements,
      firstRevealRender,
      focusResultAfterReveal,
    ),
  };
};
