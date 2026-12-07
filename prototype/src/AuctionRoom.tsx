import { useEffect, useState } from "react";
import {
  applyAuctionCommand,
  createAuctionState,
  getRequiredBidAmount,
  replayAuction,
  type AuctionCommand,
  type CreateAuctionInput,
  type AuctionPlayer,
  type AuctionState,
} from "./engine/auction/kernel";
import { applyCultureToBidderStrategy, type FranchiseCultureProfile } from "./franchise-culture";
import { getOpponentIntelligenceReports } from "./agents/opponent-intelligence";
import {
  decideFranchiseBid,
  type FranchiseBidderStrategy,
} from "./agents/franchise-bidder";
import type { PlayerValuationEstimate } from "./valuation";
import { AUCTION_SNAPSHOT_SCHEMA_VERSION, IndexedDbAuctionStore, type AuctionSnapshot } from "./career-store";

interface AuctionSessionPayload {
  readonly input: CreateAuctionInput;
  readonly state: AuctionState;
  readonly decisions: readonly string[];
  readonly retentionEnabled: boolean;
  readonly retentionPriceLakhs: number;
}

const auctionStore = new IndexedDbAuctionStore<AuctionSessionPayload>();
const AUCTION_ENGINE_VERSION = "0.1.0";

export interface AuctionRoomFranchise {
  readonly id: string;
  readonly displayName: string;
  readonly purseLakhs: number;
  readonly cultureProfile?: FranchiseCultureProfile;
}
interface AuctionRoomProps {
  readonly careerId: string;
  readonly season: number;
  readonly userFranchiseId: string;
  readonly franchises: readonly AuctionRoomFranchise[];
  readonly onExit: () => void;
}

const demoPlayers: readonly AuctionPlayer[] = [
  { id: "sandbox-retained-01", displayName: "Fictional Retained Player 01", role: "BATTER", nationality: "INDIAN", registrationStatus: "RETAINED", basePrice: { amountLakhs: 100, basis: "SIMULATED" } },
  { id: "sandbox-batter-01", displayName: "Fictional Batter 01", role: "BATTER", nationality: "INDIAN", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 50, basis: "SIMULATED" } },
  { id: "sandbox-batter-02", displayName: "Fictional Batter 02", role: "BATTER", nationality: "OVERSEAS", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 50, basis: "SIMULATED" } },
  { id: "sandbox-bowler-01", displayName: "Fictional Bowler 01", role: "BOWLER", nationality: "INDIAN", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 50, basis: "SIMULATED" } },
  { id: "sandbox-bowler-02", displayName: "Fictional Bowler 02", role: "BOWLER", nationality: "OVERSEAS", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 75, basis: "SIMULATED" } },
  { id: "sandbox-allrounder-01", displayName: "Fictional All-rounder 01", role: "ALL_ROUNDER", nationality: "INDIAN", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 100, basis: "SIMULATED" } },
  { id: "sandbox-keeper-01", displayName: "Fictional Wicketkeeper 01", role: "WICKET_KEEPER", nationality: "INDIAN", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 50, basis: "SIMULATED" } },
  { id: "sandbox-unverified-01", displayName: "Fictional Prospect · Unknown Nationality", role: "UNCLASSIFIED", nationality: "UNKNOWN", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 20, basis: "SIMULATED" } },
  { id: "sandbox-unvalued-01", displayName: "Fictional Prospect · No Valuation", role: "BATTER", nationality: "INDIAN", registrationStatus: "REGISTERED", basePrice: { amountLakhs: 20, basis: "SIMULATED" } },
];

const estimateValues: Readonly<Record<string, number>> = {
  "sandbox-batter-01": 150,
  "sandbox-batter-02": 135,
  "sandbox-bowler-01": 145,
  "sandbox-bowler-02": 155,
  "sandbox-allrounder-01": 190,
  "sandbox-keeper-01": 125,
  "sandbox-unverified-01": 20,
};
const estimates: Readonly<Record<string, PlayerValuationEstimate>> = Object.fromEntries(demoPlayers
  .filter((player) => Object.hasOwn(estimateValues, player.id))
  .map((player, index) => [
    player.id,
    {
      playerId: player.id, evaluationSeason: 2027, role: player.role,
      modelVersion: "role-weighted-performance-v1", calibrationVersion: "sandbox-fixture-v1",
      performanceIndexBps: 5000 + index * 700, confidenceBps: 8500,
      simulatedValueLakhs: estimateValues[player.id]!,
      seasonsUsed: [], weightedMatches: 0, features: [],
      explanation: ["Fictional sandbox estimate for UI and interaction testing; not a real player valuation."],
    },
  ]));

function buildStrategies(franchises: readonly AuctionRoomFranchise[]): FranchiseBidderStrategy[] {
  return franchises.map((franchise, index) => {
    const baseline: FranchiseBidderStrategy = {
      version: "phase-one-rival-v1",
      franchiseId: franchise.id,
      targetRoleCounts: {
        BATTER: 2 + (index % 2),
        BOWLER: 2 + ((index + 1) % 2),
        ALL_ROUNDER: 1,
        WICKET_KEEPER: 1,
      },
      riskToleranceBps: 2500 + (index % 5) * 1250,
      aggressionBps: 1500 + (index % 4) * 2000,
      maximumNeedPremiumBps: 1800 + (index % 3) * 600,
      maximumRiskPremiumBps: 500 + (index % 4) * 300,
      maximumAggressionPremiumBps: 500 + (index % 5) * 250,
      purseReserveLakhs: 100,
    };
    return franchise.cultureProfile
      ? applyCultureToBidderStrategy(baseline, franchise.purseLakhs, franchise.cultureProfile)
      : baseline;
  });
}

function createInitialInput(careerId: string, season: number, franchises: readonly AuctionRoomFranchise[], userFranchiseId: string, retention: { readonly enabled: boolean; readonly priceLakhs: number }): CreateAuctionInput {
  if (franchises.length < 2) throw new Error("At least two franchises are required to run an auction.");
  const pursePerFranchiseLakhs = Math.max(1, ...franchises.map((item) => item.purseLakhs));
  return {
    auctionId: "phase-one-sandbox-" + careerId + "-" + season + "-" + userFranchiseId,
    seed: season * 100 + 36,
    ruleset: {
      id: "phase-one-sandbox-v1", season, format: "CUSTOM",
      pursePerFranchiseLakhs: Math.max(1, pursePerFranchiseLakhs),
      minimumSquadSize: 0, maximumSquadSize: 25, maximumOverseasSquadSize: 8,
      bidIncrementLakhs: 25,
      bidIncrementBands: [
        { upToLakhs: 50, incrementLakhs: 25 },
        { upToLakhs: null, incrementLakhs: 50 },
      ],
      evidence: { status: "SIMULATION", effectiveSeason: season, note: "Fictional sandbox rules for internal UI testing; not an official IPL auction ruleset." },
      allowSimulationAssumptions: true,
      matchingRightsEnabled: true,
      maximumRetentionsPerFranchise: 1,
      allowAcceleratedLots: true,
      allowLotWithdrawals: true,
    },
    players: demoPlayers,
    franchises: franchises.map((item) => ({
      id: item.id, displayName: item.displayName,
      remainingPurseLakhs: Math.min(item.purseLakhs, pursePerFranchiseLakhs) - (item.id === userFranchiseId && retention.enabled ? retention.priceLakhs : 0),
      initialSquadPlayerIds: item.id === userFranchiseId && retention.enabled ? ["sandbox-retained-01"] : [],
      retainedPlayerIds: item.id === userFranchiseId && retention.enabled ? ["sandbox-retained-01"] : [],
      retentionPricesByPlayerId: item.id === userFranchiseId && retention.enabled
        ? { "sandbox-retained-01": { amountLakhs: retention.priceLakhs, basis: "SIMULATED" } }
        : {},
      preAuctionCommitmentsLakhs: pursePerFranchiseLakhs - Math.min(item.purseLakhs, pursePerFranchiseLakhs),
      matchingRightsPlayerIds: item.id === userFranchiseId ? ["sandbox-batter-01"] : [],
    })),
  };
}

const money = (amount: number) => amount >= 100 ? "₹" + (amount / 100).toFixed(2) + " Cr" : "₹" + amount + " L";

export default function AuctionRoom({ careerId, season, userFranchiseId, franchises, onExit }: AuctionRoomProps) {
  const [auctionInput, setAuctionInput] = useState(() => createInitialInput(careerId, season, franchises, userFranchiseId, { enabled: false, priceLakhs: 200 }));
  const [auction, setAuction] = useState(() => createAuctionState(auctionInput));
  const [auctionStarted, setAuctionStarted] = useState(false);
  const [savedAuction, setSavedAuction] = useState<AuctionSnapshot<AuctionSessionPayload> | null>(null);
  const [storageStatus, setStorageStatus] = useState("Local auction save is ready.");
  const [retentionEnabled, setRetentionEnabled] = useState(false);
  const [retentionPriceLakhs, setRetentionPriceLakhs] = useState(200);
  const [selectedPlayerId, setSelectedPlayerId] = useState(demoPlayers[0]!.id);
  const [notice, setNotice] = useState("Nominate a player to open the first lot.");
  const [decisions, setDecisions] = useState<string[]>([]);
  const [excludedPlayerIds, setExcludedPlayerIds] = useState<string[]>([]);
  const [error, setError] = useState("");

  const userFranchise = auction.franchises[userFranchiseId];
  const userFranchiseInput = franchises.find((item) => item.id === userFranchiseId);

  useEffect(() => {
    let active = true;
    void auctionStore.load(auctionInput.auctionId).then((snapshot) => {
      if (active) setSavedAuction(snapshot);
    }).catch((error) => {
      if (active) setStorageStatus("Local save unavailable: " + (error instanceof Error ? error.message : "unknown storage error"));
    });
    return () => { active = false; };
  }, [auctionInput.auctionId]);

  useEffect(() => {
    if (!auctionStarted) return;
    const snapshot: AuctionSnapshot<AuctionSessionPayload> = {
      id: auctionInput.auctionId,
      schemaVersion: AUCTION_SNAPSHOT_SCHEMA_VERSION,
      engineVersion: AUCTION_ENGINE_VERSION,
      updatedAt: new Date().toISOString(),
      state: { input: auctionInput, state: auction, decisions, retentionEnabled, retentionPriceLakhs },
    };
    void auctionStore.save(snapshot).then(() => {
      setSavedAuction(snapshot);
      setStorageStatus("Auction autosaved locally.");
    }).catch((error) => {
      setStorageStatus("Local autosave failed: " + (error instanceof Error ? error.message : "unknown storage error"));
    });
  }, [auction, auctionInput, auctionStarted, decisions, retentionEnabled, retentionPriceLakhs]);
  const availablePlayers = demoPlayers.filter((player) =>
    !auction.lotResults.some((result) => result.playerId === player.id) &&
    !auction.soldTo[player.id] && !excludedPlayerIds.includes(player.id) &&
    !Object.values(auction.franchises).some((franchise) => franchise.squadPlayerIds.includes(player.id)));
  const requiredBid = getRequiredBidAmount(auction);
  const userIsHighest = auction.currentLot?.currentBidderId === userFranchiseId;
  const auctionFinished = auction.phase === "COMPLETED";
  const opponentReports = getOpponentIntelligenceReports(auction, userFranchiseId);

  async function saveAuctionNow(): Promise<boolean> {
    try {
      const snapshot: AuctionSnapshot<AuctionSessionPayload> = {
        id: auctionInput.auctionId,
        schemaVersion: AUCTION_SNAPSHOT_SCHEMA_VERSION,
        engineVersion: AUCTION_ENGINE_VERSION,
        updatedAt: new Date().toISOString(),
        state: { input: auctionInput, state: auction, decisions, retentionEnabled, retentionPriceLakhs },
      };
      await auctionStore.save(snapshot);
      setSavedAuction(snapshot);
      setStorageStatus("Auction saved locally.");
      return true;
    } catch (error) {
      setStorageStatus("Local save failed: " + (error instanceof Error ? error.message : "unknown storage error"));
      setError("SAVE_FAILED: the auction could not be saved locally.");
      return false;
    }
  }

  async function resumeSavedAuction() {
    try {
      const snapshot = await auctionStore.load(auctionInput.auctionId);
      if (!snapshot) throw new Error("No saved auction was found.");
      if (snapshot.schemaVersion !== AUCTION_SNAPSHOT_SCHEMA_VERSION || snapshot.engineVersion !== AUCTION_ENGINE_VERSION) {
        throw new Error("Saved auction schema or engine version is incompatible.");
      }
      setAuctionInput(snapshot.state.input);
      setAuction(snapshot.state.state);
      setDecisions([...snapshot.state.decisions]);
      setRetentionEnabled(snapshot.state.retentionEnabled);
      setRetentionPriceLakhs(snapshot.state.retentionPriceLakhs);
      setSavedAuction(snapshot);
      setAuctionStarted(true);
      setError("");
      setNotice("Resumed the saved auction at its last committed event.");
      setStorageStatus("Saved auction restored from IndexedDB.");
    } catch (error) {
      setError("RESUME_FAILED: " + (error instanceof Error ? error.message : "unknown restore error"));
    }
  }

  async function exitAuction() {
    if (auctionStarted && !(await saveAuctionNow())) return;
    onExit();
  }

  function startAuction() {
    if (retentionEnabled && (!Number.isSafeInteger(retentionPriceLakhs) || retentionPriceLakhs < 1 || retentionPriceLakhs > (userFranchiseInput?.purseLakhs ?? 0))) return;
    const input = createInitialInput(careerId, season, franchises, userFranchiseId, { enabled: retentionEnabled, priceLakhs: retentionPriceLakhs });
    setAuctionInput(input);
    setAuction(createAuctionState(input));
    setAuctionStarted(true);
  }

  function verifyDeterministicReplay() {
    try {
      const replayed = replayAuction(auctionInput, auction.events.map((event) => event.command));
      const identical = replayed.version === auction.version &&
        JSON.stringify(replayed.events) === JSON.stringify(auction.events) &&
        JSON.stringify(replayed.franchises) === JSON.stringify(auction.franchises) &&
        JSON.stringify(replayed.soldTo) === JSON.stringify(auction.soldTo) &&
        JSON.stringify(replayed.lotResults) === JSON.stringify(auction.lotResults);
      if (identical) {
        setError("");
        setNotice("Deterministic replay verified: event history, squads and purse balances match.");
      } else {
        setError("REPLAY_MISMATCH: replayed auction state differs from the saved result.");
      }
    } catch (error) {
      setError("REPLAY_FAILED: " + (error instanceof Error ? error.message : "unknown replay error"));
    }
  }

  function dispatch(command: AuctionCommand): boolean {
    const result = applyAuctionCommand(auction, { ...command, expectedVersion: auction.version } as AuctionCommand);
    if (!result.accepted) {
      setError(result.code + ": " + result.message);
      return false;
    }
    setAuction(result.state);
    setError("");
    setNotice(result.event.detail);
    return true;
  }

  function excludeSelectedPlayer() {
    setExcludedPlayerIds((current) => current.includes(selectedPlayerId) ? current : [...current, selectedPlayerId]);
    setError("");
    const nextPlayer = availablePlayers.find((player) => player.id !== selectedPlayerId);
    if (nextPlayer) setSelectedPlayerId(nextPlayer.id);
    setNotice("Excluded the player with unresolved nationality from this sandbox auction.");
  }

  function nominate() {
    if (!dispatch({ type: "NOMINATE", playerId: selectedPlayerId, expectedVersion: auction.version })) return;
    setDecisions((current) => [...current, "You nominated " + auction.players[selectedPlayerId]!.displayName + "."]);
    const nextPlayer = availablePlayers.find((player) => player.id !== selectedPlayerId);
    if (nextPlayer) setSelectedPlayerId(nextPlayer.id);
  }

  function placeUserBid() {
    if (requiredBid === null || userIsHighest) return;
    dispatch({ type: "BID", franchiseId: userFranchiseId, amountLakhs: requiredBid, expectedVersion: auction.version });
  }

  function runRivalRound(startingState: AuctionState = auction) {
    if (!startingState.currentLot) return;
    let next = startingState;
    const rivals = franchises.filter((item) => item.id !== userFranchiseId);
    if (rivals.length === 0) return;
    const offset = startingState.lotResults.length % rivals.length;
    const ordered = [...rivals.slice(offset), ...rivals.slice(0, offset)];
    const roundDecisions: string[] = [];
    let acceptedBid = false;
    for (const rival of ordered) {
      const strategy = buildStrategies(franchises).find((item) => item.franchiseId === rival.id)!;
      const playerId = next.currentLot?.playerId;
      if (!playerId || next.phase !== "LOT_OPEN") break;
      const decision = decideFranchiseBid(next, strategy, estimates[playerId]);
      if (decision.action === "BID" && decision.command) {
        const result = applyAuctionCommand(next, decision.command);
        if (result.accepted) {
          next = result.state;
          acceptedBid = true;
          roundDecisions.push(rival.displayName + " bid " + money(decision.command.amountLakhs) + ".");
        } else {
          roundDecisions.push(rival.displayName + " passed: " + result.code + ".");
        }
      } else {
        if (decision.reason !== "ALREADY_HIGHEST_BIDDER") {
          const pass = applyAuctionCommand(next, {
            type: "PASS", franchiseId: rival.id, expectedVersion: next.version,
          });
          if (pass.accepted) next = pass.state;
          else roundDecisions.push(rival.displayName + " pass was not recorded: " + pass.code + ".");
        }
        roundDecisions.push(rival.displayName + " passed: " + decision.reason + ".");
      }
    }
    if (!acceptedBid) {
      const close = applyAuctionCommand(next, { type: "CLOSE_LOT", expectedVersion: next.version });
      if (close.accepted) next = close.state;
      roundDecisions.push("No rival raised the bid; the lot was closed.");
    }
    setAuction(next);
    setDecisions((current) => [...current, ...roundDecisions]);
    setError("");
    setNotice(acceptedBid ? "Rival round complete. You may respond to the standing bid." : "Rival round complete; the lot is settled.");
  }

  function passAndRunRivalRound() {
    const result = applyAuctionCommand(auction, { type: "PASS", franchiseId: userFranchiseId, expectedVersion: auction.version });
    if (!result.accepted) {
      setError(result.code + ": " + result.message);
      return;
    }
    setDecisions((current) => [...current, "You passed this round."]);
    runRivalRound(result.state);
  }

  function completeAuction() {
    if (availablePlayers.length > 0 || auction.phase !== "READY") return;
    dispatch({ type: "COMPLETE_AUCTION", expectedVersion: auction.version });
  }

  return (
    <main className="shell auction-room" data-testid="auction-room">
      <header className="topbar">
        <span className="eyebrow">IPL {season} · AUCTION SANDBOX</span>
        <button className="text-button" onClick={exitAuction}>← Back to career</button>
      </header>
      <section className="hero compact">
        <p className="eyebrow">PHASE 1 · PLAYABLE AUCTION</p>
        <h1>Live Auction Room</h1>
        <p className="lede">A deterministic sandbox with fictional players and nine independent rival strategies. This is not the official IPL auction register or a claim about real franchise behaviour.</p>
      </section>
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}
      {!auctionStarted ? <section className="panel pre-auction-planner">
        <p className="eyebrow">PRE-AUCTION MANAGEMENT</p>
        <h2>Retention and purse plan</h2>
        <p>Configure one fictional retention before the auction. Retention price and other pre-auction commitments are reconciled against the franchise purse.</p>
        <label className="check-row">
          <input aria-label="Retain fictional player" type="checkbox" checked={retentionEnabled} onChange={(event) => setRetentionEnabled(event.target.checked)} />
          Retain Fictional Retained Player 01
        </label>
        {retentionEnabled && <label>Retention price (₹ lakh)
          <input aria-label="Retention price in lakh" type="number" min="1" max={userFranchiseInput?.purseLakhs ?? 0} value={retentionPriceLakhs} onChange={(event) => setRetentionPriceLakhs(Number(event.target.value))} />
        </label>}
        <p>Estimated remaining purse after retention: <strong>{money((userFranchiseInput?.purseLakhs ?? 0) - (retentionEnabled ? retentionPriceLakhs : 0))}</strong></p>
        <button className="primary" onClick={startAuction} disabled={retentionEnabled && (!Number.isSafeInteger(retentionPriceLakhs) || retentionPriceLakhs < 1 || retentionPriceLakhs > (userFranchiseInput?.purseLakhs ?? 0))}>Start auction</button>
        {savedAuction && savedAuction.state.state.phase !== "COMPLETED" && <button className="secondary" onClick={resumeSavedAuction}>Resume saved auction</button>}
        <p role="status">{storageStatus}</p>
      </section> : <>
      <p className="storage-status" role="status">{storageStatus}</p>
      <button className="secondary" onClick={() => void saveAuctionNow()}>Save auction</button>
      <section className="summary-grid" aria-label="Franchise purse dashboard">
        {franchises.map((item) => {
          const state = auction.franchises[item.id]!;
          return <div className="panel" key={item.id} data-testid={"franchise-" + item.id}>
            <small>{item.displayName}</small>
            <strong>{money(state.remainingPurseLakhs)}</strong>
            <span>{state.squadPlayerIds.length} players</span>
            <span>Pre-auction commitments: {money(state.preAuctionCommitmentsLakhs)}</span>
            {state.retainedPlayerIds.length > 0 && <span>Retained: {state.retainedPlayerIds.map((id) => auction.players[id]!.displayName).join(", ")} · Spend {money(state.retentionSpendLakhs)}</span>}
            {item.id === userFranchiseId && <b className="tag">YOUR FRANCHISE</b>}
          </div>;
        })}
      </section>
      {auction.phase !== "COMPLETED" ? (
        <section className="panel auction-controls">
          <p className="eyebrow">AUCTION CONTROL</p>
          {auction.phase === "RTM_PENDING" ? <>
            <h2>Right to Match decision</h2>
            <p>{auction.franchises[auction.currentLot!.pendingMatchingRightFranchiseId!]!.displayName} may match the standing bid of {money(auction.currentLot!.currentBidLakhs!)} for {auction.players[auction.currentLot!.playerId]!.displayName}.</p>
            {auction.currentLot!.pendingMatchingRightFranchiseId === userFranchiseId ? <>
              <button className="primary" onClick={() => dispatch({ type: "EXERCISE_RTM", franchiseId: userFranchiseId, expectedVersion: auction.version })}>Exercise matching right</button>
              <button className="secondary" onClick={() => dispatch({ type: "DECLINE_RTM", franchiseId: userFranchiseId, expectedVersion: auction.version })}>Decline matching right</button>
            </> : <p role="status">Waiting for the matching-right holder to decide.</p>}
          </> : auction.phase === "READY" ? <>
            <h2>Nominate the next player</h2>
            <label>Available player<select aria-label="Available player" value={selectedPlayerId} onChange={(event) => setSelectedPlayerId(event.target.value)}>
              {availablePlayers.map((player) => <option key={player.id} value={player.id}>{player.displayName} · {player.role.replaceAll("_", " ")} · Reserve {money(player.basePrice.amountLakhs)}</option>)}
            </select></label>
            <button className="primary" onClick={nominate} disabled={availablePlayers.length === 0}>Nominate selected player</button>
            {error.startsWith("UNKNOWN_NATIONALITY") && <button className="secondary" onClick={excludeSelectedPlayer}>Exclude player from sandbox pool</button>}
            {availablePlayers.length === 0 && <button className="primary" onClick={completeAuction}>Complete auction</button>}
          </> : <>
            <h2>{auction.players[auction.currentLot!.playerId]!.displayName} · Lot attempt {auction.currentLot!.attemptNumber}</h2>
            <div className="summary-grid">
              <div><small>Opening price</small><strong>{money(auction.currentLot!.openingPriceLakhs)}</strong></div>
              <div><small>Current bid</small><strong>{auction.currentLot!.currentBidLakhs === null ? "No bids" : money(auction.currentLot!.currentBidLakhs)}</strong></div>
              <div><small>Highest bidder</small><strong>{auction.currentLot!.currentBidderId ? auction.franchises[auction.currentLot!.currentBidderId]!.displayName : "None"}</strong></div>
            </div>
            <p>Next legal bid: <strong>{requiredBid === null ? "—" : money(requiredBid)}</strong></p>
            <button className="primary" onClick={placeUserBid} disabled={userIsHighest || requiredBid === null || (userFranchise?.remainingPurseLakhs ?? 0) < requiredBid}>Place bid {requiredBid === null ? "" : money(requiredBid)}</button>
            <button className="secondary" onClick={passAndRunRivalRound}>Pass and let rivals bid</button>
            <button className="secondary" onClick={() => runRivalRound()}>Run rival bidding round</button>
            {auction.ruleset.allowLotWithdrawals && <button className="secondary" onClick={() => dispatch({ type: "WITHDRAW_LOT", expectedVersion: auction.version })}>Withdraw lot</button>}
          </>}
        </section>
      ) : <section className="panel">
        <p className="eyebrow">AUCTION COMPLETE</p><h2>Final squads</h2>
        <button className="secondary" onClick={verifyDeterministicReplay}>Verify deterministic replay</button>
        {franchises.map((item) => <p key={item.id}><strong>{item.displayName}</strong>: {auction.franchises[item.id]!.squadPlayerIds.map((id) => auction.players[id]!.displayName).join(", ") || "No purchases"}</p>)}
      </section>}
      <section className="panel opponent-intelligence" data-testid="opponent-intelligence">
        <p className="eyebrow">PUBLIC RIVAL INTELLIGENCE</p>
        <h2>What rivals have revealed</h2>
        <p className="muted">Reports are reconstructed only from public bids and passes in this auction. No rival's private strategy, hidden memory or internal profile is inspected. These are uncertain behavioural estimates, not predictions of intent.</p>
        <div className="opponent-report-list">
          {opponentReports.map((report) => (
            <article key={report.franchiseId} data-testid={"opponent-report-" + report.franchiseId}>
              <h3>{report.displayName}</h3>
              <p>Bid participation: {(report.bidParticipationBps / 100).toFixed(1)}% · 95% range {(report.bidParticipationLowerBps / 100).toFixed(1)}–{(report.bidParticipationUpperBps / 100).toFixed(1)}%</p>
              <p>{report.observationCount} public decisions · {report.observedBids} bids · {report.observedPasses} passes · {report.confidence.toLowerCase()} confidence</p>
              <p>{report.averageBidPremiumBps === null
                ? "Average bid premium: no observed bids"
                : "Average bid premium over reserve: " + (report.averageBidPremiumBps / 100).toFixed(1) + "%"}</p>
              <p>Observed role focus: {Object.entries(report.roleActivity)
                .filter(([, activity]) => activity.observations > 0)
                .sort((a, b) => b[1].observations - a[1].observations || a[0].localeCompare(b[0]))
                .map(([role, activity]) => role.replaceAll("_", " ") + " (" + activity.observations + ")")
                .join(", ") || "No role evidence yet"}</p>
              <small>{report.tendency.replaceAll("_", " ").toLowerCase()} · public auction events only</small>
            </article>
          ))}
        </div>
      </section>
      <section className="panel">
        <p className="eyebrow">EVENT HISTORY</p><h2>Bid and decision log</h2>
        <ol>{auction.events.map((event) => <li key={event.sequence}>#{event.sequence} · {event.detail}</li>)}</ol>
        {decisions.length > 0 && <ul>{decisions.map((item, index) => <li key={index}>{item}</li>)}</ul>}
        {auction.lotResults.length > 0 && <><h3>Settled lots</h3>{auction.lotResults.map((result) => <p key={result.playerId + "-" + result.attemptNumber}>{auction.players[result.playerId]!.displayName} · Attempt {result.attemptNumber}: {result.status}{result.winnerFranchiseId ? " · " + auction.franchises[result.winnerFranchiseId]!.displayName + " · " + money(result.soldPriceLakhs ?? 0) : ""}{(result.status === "UNSOLD" || result.status === "WITHDRAWN") && auction.ruleset.allowAcceleratedLots && auction.phase === "READY" && <button className="secondary" onClick={() => dispatch({ type: "NOMINATE", playerId: result.playerId, accelerated: true, expectedVersion: auction.version })}>Re-enter accelerated lot</button>}</p>)}</>}
      </section>
      </>}
    </main>
  );
}
