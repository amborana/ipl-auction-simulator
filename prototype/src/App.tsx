import { useEffect, useMemo, useState } from "react";
import {
  acceptPlayerCounter,
  advanceNegotiationRound,
  closePreAuctionWindow,
  createCustomPlayer,
  getFranchiseSigningSummary,
  resolvePlayerMarket,
  submitOffer,
  withdrawOffer,
  type CustomPlayerDraft,
  type PreAuctionRules,
  type PreAuctionState,
} from "./pre-auction";
import { getFranchisesForSeason, IPL_SEASONS, DEFAULT_IPL_SEASON, createSeasonMarket, getDefaultAuctionPurseCr } from "./ipl-seasons";
import { getAvailablePlayerPoolSeasons } from "./player-data";
import { getVenueRegistryForSeason } from "./venue-context";
import { IndexedDbCareerStore, type CareerSave } from "./career-store";
import { classifyCareerSave, type SeasonCareerSnapshot } from "./career-migrations";
import AuctionRoom from "./AuctionRoom";
import { createFranchiseCultureProfile, generateFranchiseCultureProfile, type FranchiseCultureArchetype } from "./franchise-culture";
import { createLeadershipStructure, generateLeadershipStructure, getLeadershipAuthoritySummary, type LeadershipGovernanceModel, type LeadershipRole } from "./leadership-authority";
import { createStaffMarket, getStaffBudgetSummary, hireStaffCandidate, STAFF_ROLE_LABELS } from "./staff-management";
import { getTeamDynamicsSummary, hydrateTeamDynamicsState, mediateRelationship, registerTeamMember, runTeamMeeting } from "./team-dynamics";
import { getPlayerDevelopmentSummary, hydratePlayerDevelopmentState, registerPlayerDevelopment, runTrainingSession as applyTrainingSession, type DevelopmentFocus, type TrainingIntensity } from "./player-development";

type CareerSnapshot = SeasonCareerSnapshot;
const store = new IndexedDbCareerStore<CareerSnapshot>();
const DEFAULT_RULES: PreAuctionRules = {
  maxSigningsPerFranchise: 3,
  maxContractYears: 3,
  minimumOfferLakhs: 20,
  maximumOfferLakhs: 2000,
  offerLifetimeRounds: 2,
  maximumCounterRounds: 2,
  allowCustomPlayer: true,
  customPlayerAttributeBudget: 160,
  maximumPlayerAttribute: 100,
};
const money = (lakhs: number) => lakhs >= 100 ? `₹${(lakhs / 100).toFixed(2)} Cr` : `₹${lakhs} L`;
const active = (status: string) => status === "PENDING" || status === "COUNTERED";
const roleLabel = (role: string) => role === "UNCLASSIFIED" ? "ROLE UNVERIFIED" : role.replaceAll("_", " ");
const statValue = (value: number | null | undefined, suffix = "") => value === null || value === undefined ? "—" : `${value}${suffix}`;

export default function App() {
  const [ready, setReady] = useState(false);
  const [market, setMarket] = useState<PreAuctionState | null>(null);
  const [careerId, setCareerId] = useState("");
  const [seasonYear, setSeasonYear] = useState(DEFAULT_IPL_SEASON);
  const [selectedVenueId, setSelectedVenueId] = useState(() => getVenueRegistryForSeason(DEFAULT_IPL_SEASON)?.venues[0]?.id ?? "");
  const [initialPurseCr, setInitialPurseCr] = useState(getDefaultAuctionPurseCr(DEFAULT_IPL_SEASON));
  const [initialStaffBudgetCr, setInitialStaffBudgetCr] = useState(5);
  const [playerSearch, setPlayerSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [teamFilter, setTeamFilter] = useState("ALL");
  const [statsFilter, setStatsFilter] = useState("ALL");
  const [playerSort, setPlayerSort] = useState("NAME");
  const [franchiseMode, setFranchiseMode] = useState<"REAL" | "CUSTOM">("REAL");
  const [cultureArchetype, setCultureArchetype] = useState<FranchiseCultureArchetype>("BALANCED");
  const [governanceModel, setGovernanceModel] = useState<LeadershipGovernanceModel>("DIRECTOR_LED");
  const [selectedStaffCandidateId, setSelectedStaffCandidateId] = useState("");
  const [staffAnnualSalaryLakhs, setStaffAnnualSalaryLakhs] = useState(50);
  const [staffContractYears, setStaffContractYears] = useState(2);
  const [staffActorRole, setStaffActorRole] = useState<LeadershipRole>("DIRECTOR_OF_CRICKET");
  const [selectedDevelopmentPlayerId, setSelectedDevelopmentPlayerId] = useState("");
  const [trainingFocus, setTrainingFocus] = useState<DevelopmentFocus>("BATTING");
  const [trainingIntensity, setTrainingIntensity] = useState<TrainingIntensity>("BALANCED");
  const [selectedTrainingCoachId, setSelectedTrainingCoachId] = useState("");
  const [selectedHistoricalFranchiseId, setSelectedHistoricalFranchiseId] = useState("chennai-super-kings");
  const [customFranchiseName, setCustomFranchiseName] = useState("");
  const [customFranchiseCity, setCustomFranchiseCity] = useState("");
  const [replacedFranchiseId, setReplacedFranchiseId] = useState<string | null>(null);
  const [userFranchiseId, setUserFranchiseId] = useState<string>("chennai-super-kings");
  const [selectedPlayerId, setSelectedPlayerId] = useState("p-arya");
  const [rules, setRules] = useState<PreAuctionRules>(DEFAULT_RULES);
  const [salary, setSalary] = useState(160);
  const [contractYears, setContractYears] = useState(2);
  const [promisedRole, setPromisedRole] = useState<"CORE" | "ROTATION" | "DEVELOPMENT">("CORE");
  const [customName, setCustomName] = useState("");
  const [customAge, setCustomAge] = useState(20);
  const [customRole, setCustomRole] = useState<CustomPlayerDraft["role"]>("ALL_ROUNDER");
  const [batting, setBatting] = useState(75);
  const [bowling, setBowling] = useState(70);
  const [customSalary, setCustomSalary] = useState(60);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [showAuctionRoom, setShowAuctionRoom] = useState(false);

  useEffect(() => {
    let mounted = true;
    void store.list().then(async (records) => {
      if (!mounted) return;
      if (records.length > 0) {
        const latest = await store.load(records[0]!.id);
        if (mounted && latest) {
          const result = classifyCareerSave(latest);
          if (result.kind === "CURRENT" || result.kind === "MIGRATED") {
            const state = result.save.state;
            setCareerId(result.save.id);
            const restoredMarket: PreAuctionState = {
              ...state.market,
              franchises: Object.fromEntries(Object.values(state.market.franchises).map((team) => [team.id, {
                ...team,
                cultureProfile: team.cultureProfile ?? (team.id === state.userFranchiseId
                  ? createFranchiseCultureProfile("BALANCED", "USER_SELECTED")
                  : generateFranchiseCultureProfile(state.market.seed, team.id)),
                leadershipStructure: team.leadershipStructure ?? (team.id === state.userFranchiseId
                  ? createLeadershipStructure(team.id, "DIRECTOR_LED")
                  : generateLeadershipStructure(state.market.seed, team.id)),
                staffMarket: team.staffMarket ?? createStaffMarket(state.market.seed, team.id, 500),
                development: team.development ?? hydratePlayerDevelopmentState(
                  state.market.seed,
                  team.id,
                  team.signedPlayerIds.flatMap((playerId) => {
                    const player = state.market.players[playerId];
                    return player ? [{ id: player.id, role: player.role }] : [];
                  }),
                ),
                teamDynamics: team.teamDynamics ?? hydrateTeamDynamicsState(
                  state.market.seed,
                  team.id,
                  [
                    ...team.signedPlayerIds.flatMap((playerId) => {
                      const player = state.market.players[playerId];
                      return player ? [{
                        id: player.id, displayName: player.displayName, kind: "PLAYER" as const,
                        role: player.role, initialMoraleBps: 6_500,
                      }] : [];
                    }),
                    ...Object.values(team.staffMarket?.contracts ?? {}).map((contract) => ({
                      id: contract.candidateId, displayName: contract.displayName, kind: "STAFF" as const,
                      role: STAFF_ROLE_LABELS[contract.role], initialMoraleBps: 7_000,
                    })),
                  ],
                ),
              }])),
            };
            setMarket(restoredMarket);
            setRules(state.market.rules);
            setUserFranchiseId(state.userFranchiseId);
            setSelectedPlayerId(state.selectedPlayerId);
            setSeasonYear(state.seasonYear);
            setFranchiseMode(state.franchiseMode);
            setReplacedFranchiseId(state.replacedFranchiseId);
            setInitialPurseCr(state.initialPurseLakhs! / 100);
            const restoredFranchise = restoredMarket.franchises[state.userFranchiseId]!;
            setInitialStaffBudgetCr((restoredFranchise.staffMarket?.budgetLakhs ?? 500) / 100);
            const restoredStaffCandidates = Object.values(restoredFranchise.staffMarket?.candidates ?? {}).filter((candidate) => candidate.status === "AVAILABLE");
            setSelectedStaffCandidateId(restoredStaffCandidates[0]?.id ?? "");
            setStaffAnnualSalaryLakhs(restoredStaffCandidates[0]?.askingSalaryLakhs ?? 50);
            setStaffActorRole(restoredFranchise.leadershipStructure?.authorityByDomain.STAFFING[0] ?? "DIRECTOR_OF_CRICKET");
            setSelectedDevelopmentPlayerId(restoredFranchise.signedPlayerIds[0] ?? "");
            setSelectedTrainingCoachId(Object.values(restoredFranchise.staffMarket?.contracts ?? {}).find((contract) => contract.role === "BATTING_COACH")?.candidateId ?? "");
            setCultureArchetype(restoredMarket.franchises[state.userFranchiseId]?.cultureProfile?.archetype ?? "BALANCED");
            setGovernanceModel(restoredMarket.franchises[state.userFranchiseId]?.leadershipStructure?.governanceModel ?? "DIRECTOR_LED");
            setMessage(result.kind === "MIGRATED"
              ? "Your saved career was upgraded to the current save format."
              : "Your saved career has been restored.");
          } else if (result.kind === "LEGACY_DEMO") {
            setMessage("A previous fictional demo career is preserved but cannot be converted safely to a real IPL season. Start a new season-aware career; the old save has not been deleted.");
          } else if (result.kind === "UNSUPPORTED") {
            setMessage("This career was saved by a newer or unsupported version. It has been preserved without changes.");
          } else {
            setMessage("The saved career data is invalid or incomplete. It has been preserved; start a new career rather than overwriting it.");
          }
        }
      }
    }).catch(() => {
      if (mounted) setError("Local career storage is unavailable in this browser.");
    }).finally(() => {
      if (mounted) setReady(true);
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!ready || !market || !careerId) return;
    const save: CareerSave<CareerSnapshot> = {
      id: careerId,
      schemaVersion: 4,
      engineVersion: "0.1.0",
      updatedAt: new Date().toISOString(),
      state: { market, userFranchiseId, selectedPlayerId, seasonYear, franchiseMode, replacedFranchiseId, initialPurseLakhs: initialPurseCr * 100 },
    };
    void store.save(save).then(() => setSaved(true)).catch(() => {
      setSaved(false);
      setError("Could not save this career locally. Check browser storage permissions.");
    });
  }, [ready, market, careerId, userFranchiseId, selectedPlayerId, seasonYear, franchiseMode, replacedFranchiseId, initialPurseCr]);

  const franchise = market?.franchises[userFranchiseId];
  const staffMarket = franchise?.staffMarket;
  const staffSummary = staffMarket ? getStaffBudgetSummary(staffMarket) : null;
  const availableStaffCandidates = staffMarket ? Object.values(staffMarket.candidates).filter((candidate) => candidate.status === "AVAILABLE") : [];
  const staffingAuthorityRoles = franchise?.leadershipStructure?.authorityByDomain.STAFFING ?? ["DIRECTOR_OF_CRICKET"];
  const teamDynamics = franchise?.teamDynamics;
  const teamDynamicsSummary = teamDynamics ? getTeamDynamicsSummary(teamDynamics) : null;
  const development = franchise?.development;
  const developmentSummary = development && selectedDevelopmentPlayerId
    ? getPlayerDevelopmentSummary(development, selectedDevelopmentPlayerId)
    : null;
  const developmentProfiles = development ? Object.values(development.profiles) : [];
  const trainingCoaches = Object.values(staffMarket?.contracts ?? {}).filter((contract) => contract.status === "ACTIVE");
  const selectedTrainingCoach = trainingCoaches.find((contract) => contract.candidateId === selectedTrainingCoachId);
  const selectedTrainingCoachCandidate = selectedTrainingCoach ? staffMarket?.candidates[selectedTrainingCoach.candidateId] : undefined;
  const signingSummary = useMemo(
    () => market ? getFranchiseSigningSummary(market, userFranchiseId) : null,
    [market, userFranchiseId],
  );
  const players = market ? Object.values(market.players) : [];
  const teamOptions = useMemo(() => [...new Set(players.flatMap((player) => player.teams ?? (player.team ? [player.team] : [])))].sort(), [players]);
  const filteredPlayers = useMemo(() => {
    const query = playerSearch.trim().toLocaleLowerCase();
    const filtered = players.filter((player) => {
      const matchesQuery = !query || `${player.displayName} ${(player.teams ?? (player.team ? [player.team] : [])).join(" ")} ${player.role}`.toLocaleLowerCase().includes(query);
      const matchesRole = roleFilter === "ALL" || player.role === roleFilter;
      const playerTeams = player.teams ?? (player.team ? [player.team] : []);
      const matchesTeam = teamFilter === "ALL" || (teamFilter === "UNASSIGNED" ? playerTeams.length === 0 : playerTeams.includes(teamFilter));
      const hasStats = Boolean(player.seasonStats);
      const matchesStats = statsFilter === "ALL" || (statsFilter === "WITH_STATS" ? hasStats : !hasStats);
      return matchesQuery && matchesRole && matchesTeam && matchesStats;
    });
    return filtered.sort((a, b) => {
      if (playerSort === "MATCHES") return (b.seasonMatches ?? 0) - (a.seasonMatches ?? 0) || a.displayName.localeCompare(b.displayName);
      if (playerSort === "RUNS") return (b.seasonStats?.batting.runs ?? -1) - (a.seasonStats?.batting.runs ?? -1) || a.displayName.localeCompare(b.displayName);
      if (playerSort === "WICKETS") return (b.seasonStats?.bowling.wickets ?? -1) - (a.seasonStats?.bowling.wickets ?? -1) || a.displayName.localeCompare(b.displayName);
      if (playerSort === "VALUE_HIGH") return b.expectedSalaryLakhs - a.expectedSalaryLakhs || a.displayName.localeCompare(b.displayName);
      if (playerSort === "VALUE_LOW") return a.expectedSalaryLakhs - b.expectedSalaryLakhs || a.displayName.localeCompare(b.displayName);
      return a.displayName.localeCompare(b.displayName);
    });
  }, [players, playerSearch, roleFilter, teamFilter, statsFilter, playerSort]);
  const selectedPlayer = market?.players[selectedPlayerId];
  const selectedPlayerTeams = selectedPlayer?.teams ?? (selectedPlayer?.team ? [selectedPlayer.team] : []);
  const selectedOffers = market ? Object.values(market.offers).filter((offer) => offer.playerId === selectedPlayerId) : [];
  const counter = selectedOffers.find((offer) => offer.franchiseId === userFranchiseId && offer.status === "COUNTERED");
  const unresolved = market ? Object.values(market.offers).some((offer) => active(offer.status)) : false;

  function runAction(action: () => PreAuctionState, success: string) {
    try {
      setError("");
      setMarket(action());
      setMessage(success);
      setSaved(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong.");
    }
  }

  function startCareer() {
    try {
      const seedBuffer = new Uint32Array(1);
      crypto.getRandomValues(seedBuffer);
      const next = createSeasonMarket(seedBuffer[0]!, rules, seasonYear, {
        mode: franchiseMode,
        selectedFranchiseId: selectedHistoricalFranchiseId,
        customName: customFranchiseName,
        customCity: customFranchiseCity,
      }, initialPurseCr * 100, initialStaffBudgetCr * 100,
      getVenueRegistryForSeason(seasonYear) ? selectedVenueId : undefined);
      const selectedTeam = Object.values(next.franchises).find((team) => team.id.startsWith("custom-replacement-")) ?? next.franchises[franchiseMode === "REAL" ? selectedHistoricalFranchiseId : `custom-replacement-${selectedHistoricalFranchiseId}`];
      if (!selectedTeam) throw new Error("Could not resolve the selected franchise");
      setUserFranchiseId(selectedTeam.id);
      setSelectedPlayerId(Object.keys(next.players)[0] ?? "");
      setReplacedFranchiseId(next.replacedFranchiseId);
      setInitialStaffBudgetCr((selectedTeam.staffMarket?.budgetLakhs ?? initialStaffBudgetCr * 100) / 100);
      const initialStaffCandidate = Object.values(selectedTeam.staffMarket?.candidates ?? {}).find((candidate) => candidate.status === "AVAILABLE");
      setSelectedStaffCandidateId(initialStaffCandidate?.id ?? "");
      setStaffAnnualSalaryLakhs(initialStaffCandidate?.askingSalaryLakhs ?? 50);
      setStaffActorRole(createLeadershipStructure(selectedTeam.id, governanceModel).authorityByDomain.STAFFING[0] ?? "DIRECTOR_OF_CRICKET");
      const cultureAdjustedMarket: PreAuctionState = {
        ...next,
        franchises: {
          ...next.franchises,
          [selectedTeam.id]: {
            ...selectedTeam,
            cultureProfile: createFranchiseCultureProfile(cultureArchetype, "USER_SELECTED"),
            leadershipStructure: createLeadershipStructure(selectedTeam.id, governanceModel),
          },
        },
      };
      setMarket(cultureAdjustedMarket);
      setCareerId(crypto.randomUUID());
      setMessage(`IPL ${seasonYear} player pool loaded. Market estimates are simulated; player records are sourced.`);
      setError("");
      setSaved(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create career.");
    }
  }

  function createPlayer() {
    if (!market) return;
    const draft: CustomPlayerDraft = {
      id: `custom-${crypto.randomUUID()}`,
      displayName: customName,
      age: customAge,
      role: customRole,
      attributes: { batting, bowling },
      minimumSalaryLakhs: Math.max(rules.minimumOfferLakhs, Math.floor(customSalary * 0.7)),
      expectedSalaryLakhs: customSalary,
      preferredContractYears: Math.min(2, rules.maxContractYears),
      salaryWeightBps: 3000,
      opportunityWeightBps: 4000,
      cultureWeightBps: 2000,
      prestigeWeightBps: 1000,
      acceptanceThresholdBps: 4200,
    };
    runAction(() => createCustomPlayer(market, draft), "Your custom player has entered the market.");
  }

  function submitUserOffer() {
    if (!market) return;
    runAction(() => submitOffer(market, {
      id: `offer-${crypto.randomUUID()}`,
      playerId: selectedPlayerId,
      franchiseId: userFranchiseId,
      terms: { salaryLakhs: salary, contractYears, promisedRole },
    }), "Offer submitted. The player will consider it alongside other opportunities.");
  }

  function addRivalInterest() {
    if (!market || !selectedPlayer) return;
    const rival = Object.values(market.franchises).find((team) => team.id !== userFranchiseId);
    if (!rival) return;
    const rivalSalary = Math.min(rules.maximumOfferLakhs, Math.max(rules.minimumOfferLakhs, Math.round(selectedPlayer.expectedSalaryLakhs * 1.1)));
    runAction(() => submitOffer(market, {
      id: `rival-${crypto.randomUUID()}`,
      playerId: selectedPlayerId,
      franchiseId: rival.id,
      terms: { salaryLakhs: rivalSalary, contractYears: selectedPlayer.preferredContractYears, promisedRole: "ROTATION" },
    }), `${rival.displayName} has entered the bidding. This is a test-market action.`);
  }

  function registerSignedPlayer(state: PreAuctionState, franchiseId: string, playerId: string): PreAuctionState {
    const team = state.franchises[franchiseId];
    const player = state.players[playerId];
    if (!team || !player) return state;
    let updatedTeam = team;
    if (team.teamDynamics && !Object.hasOwn(team.teamDynamics.members, playerId)) {
      const dynamics = registerTeamMember(team.teamDynamics, {
        id: player.id, displayName: player.displayName, kind: "PLAYER",
        role: player.role, initialMoraleBps: 6_500,
      });
      if (dynamics.accepted) updatedTeam = { ...updatedTeam, teamDynamics: dynamics.state };
    }
    if (team.development && !Object.hasOwn(team.development.profiles, playerId)) {
      const profile = registerPlayerDevelopment(team.development, { id: player.id, role: player.role });
      if (profile.accepted) updatedTeam = { ...updatedTeam, development: profile.state };
    }
    if (updatedTeam === team) return state;
    return { ...state, franchises: { ...state.franchises, [franchiseId]: updatedTeam } };
  }

  function acceptCounter(offerId: string) {
    if (!market) return;
    const offer = market.offers[offerId];
    if (!offer) return;
    try {
      const accepted = acceptPlayerCounter(market, offerId);
      const next = registerSignedPlayer(accepted, offer.franchiseId, offer.playerId);
      setMarket(next);
      if (offer.franchiseId === userFranchiseId) setSelectedDevelopmentPlayerId(offer.playerId);
      setMessage("Counteroffer accepted. Player signed and development profile created.");
      setError("");
      setSaved(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not accept the player counteroffer.");
    }
  }

  function resolvePlayer() {
    if (!market) return;
    try {
      const result = resolvePlayerMarket(market, selectedPlayerId);
      let nextState = result.state;
      if (result.decision.outcome === "ACCEPTED" && result.decision.selectedOfferId) {
        const acceptedOffer = market.offers[result.decision.selectedOfferId];
        if (acceptedOffer) {
          nextState = registerSignedPlayer(nextState, acceptedOffer.franchiseId, selectedPlayerId);
          if (acceptedOffer.franchiseId === userFranchiseId) setSelectedDevelopmentPlayerId(selectedPlayerId);
        }
      }
      setMarket(nextState);
      setMessage(result.decision.outcome === "NO_OFFERS"
        ? "There are no active offers for this player."
        : `Player decision: ${result.decision.outcome.toLowerCase()}.`);
      setError("");
      setSaved(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not resolve player decision.");
    }
  }

  function hireSelectedStaff() {
    if (!market || !franchise?.staffMarket || !franchise.leadershipStructure || !selectedStaffCandidateId) return;
    const result = hireStaffCandidate(franchise.staffMarket, franchise.leadershipStructure, {
      candidateId: selectedStaffCandidateId,
      annualSalaryLakhs: staffAnnualSalaryLakhs,
      contractYears: staffContractYears,
      proposedByRole: staffActorRole,
      expectedVersion: franchise.staffMarket.version,
    });
    if (!result.accepted) {
      setError(result.message);
      setMessage("");
      return;
    }
    const dynamicsResult = franchise.teamDynamics
      ? registerTeamMember(franchise.teamDynamics, {
          id: result.contract.candidateId,
          displayName: result.contract.displayName,
          kind: "STAFF",
          role: STAFF_ROLE_LABELS[result.contract.role],
          initialMoraleBps: 7_000,
        })
      : null;
    const updatedMarket: PreAuctionState = {
      ...market,
      franchises: {
        ...market.franchises,
        [userFranchiseId]: {
          ...franchise,
          staffMarket: result.state,
          ...(dynamicsResult?.accepted ? { teamDynamics: dynamicsResult.state } : {}),
        },
      },
    };
    setMarket(updatedMarket);
    const nextCandidate = Object.values(result.state.candidates).find((candidate) => candidate.status === "AVAILABLE");
    setSelectedStaffCandidateId(nextCandidate?.id ?? "");
    setStaffAnnualSalaryLakhs(nextCandidate?.askingSalaryLakhs ?? 50);
    setMessage("Staff contract signed: " + result.contract.displayName + " · " + result.contract.contractYears + " seasons.");
    setError("");
    setSaved(false);
  }

  function runPlayerTraining() {
    if (!market || !franchise?.development || !selectedDevelopmentPlayerId) return;
    const coach = selectedTrainingCoach && selectedTrainingCoachCandidate
      ? {
          candidateId: selectedTrainingCoach.candidateId,
          role: selectedTrainingCoach.role,
          skillBps: selectedTrainingCoachCandidate.primarySkillBps,
        }
      : undefined;
    const result = applyTrainingSession(franchise.development, {
      playerId: selectedDevelopmentPlayerId,
      focus: trainingFocus,
      intensity: trainingIntensity,
      ...(coach ? { coach } : {}),
      expectedVersion: franchise.development.version,
    });
    if (!result.accepted) {
      setError(result.message);
      setMessage("");
      return;
    }
    setMarket({
      ...market,
      franchises: {
        ...market.franchises,
        [userFranchiseId]: { ...franchise, development: result.state },
      },
    });
    setMessage("Training session completed. " + trainingFocus.toLowerCase() + " improved by " + result.gainBps + " basis points.");
    setError("");
    setSaved(false);
  }

  function holdTeamMeeting() {
    if (!market || !franchise?.teamDynamics) return;
    const result = runTeamMeeting(franchise.teamDynamics, franchise.teamDynamics.version);
    if (!result.accepted) {
      setError(result.message);
      return;
    }
    setMarket({
      ...market,
      franchises: {
        ...market.franchises,
        [userFranchiseId]: { ...franchise, teamDynamics: result.state },
      },
    });
    setMessage("Team meeting completed. Morale and trust have improved.");
    setError("");
    setSaved(false);
  }

  function mediateTeamRelationship(relationshipId: string) {
    if (!market || !franchise?.teamDynamics) return;
    const result = mediateRelationship(franchise.teamDynamics, relationshipId, franchise.teamDynamics.version);
    if (!result.accepted) {
      setError(result.message);
      return;
    }
    setMarket({
      ...market,
      franchises: {
        ...market.franchises,
        [userFranchiseId]: { ...franchise, teamDynamics: result.state },
      },
    });
    setMessage("Mediation completed. Trust and chemistry improved; tension reduced.");
    setError("");
    setSaved(false);
  }

  function closeWindow() {
    if (!market) return;
    runAction(() => closePreAuctionWindow(market), "Signing window closed. Your squad is ready for the main auction.");
  }

  if (!ready) return <main className="shell"><p>Loading local career data…</p></main>;

  if (!market) return (
    <main className="shell">
      <header className="hero">
        <p className="eyebrow">FRANCHISE MANAGEMENT · CAREER MODE</p>
        <h1>Build a legacy.<br/><em>One decision at a time.</em></h1>
        <p className="lede">Create your franchise career, shape its recruitment rules and negotiate with players before the main auction begins.</p>
      </header>
      <section className="panel setup">
        <div className="section-heading"><div><p className="eyebrow">01 / CAREER SETUP</p><h2>Choose your era</h2></div><span className="tag">HISTORICAL FRANCHISE MODE</span></div>
        <div className="rules-grid season-setup-grid">
          <label>IPL season<select value={seasonYear} onChange={(e) => { const year = Number(e.target.value); setSeasonYear(year); setInitialPurseCr(getDefaultAuctionPurseCr(year)); setSelectedVenueId(getVenueRegistryForSeason(year)?.venues[0]?.id ?? ""); const first = getFranchisesForSeason(year)[0]; if (first) setSelectedHistoricalFranchiseId(first.id); }}>
            {IPL_SEASONS.slice().reverse().map((year) => <option key={year} value={year}>{year} season {getAvailablePlayerPoolSeasons().includes(year) ? "· data ready" : "· import required"}</option>)}
          </select><small>Choose a historical starting point from 2008 onward.</small></label>
          <label>Franchise type<select value={franchiseMode} onChange={(e) => setFranchiseMode(e.target.value as "REAL" | "CUSTOM")}><option value="REAL">Take over an IPL franchise</option><option value="CUSTOM">Create my own franchise</option></select><small>Custom clubs replace one team from this season; team count stays unchanged.</small></label>
          <label>Franchise to take over / replace<select value={selectedHistoricalFranchiseId} onChange={(e) => setSelectedHistoricalFranchiseId(e.target.value)}>
            {getFranchisesForSeason(seasonYear).map((team) => <option key={team.id} value={team.id}>{team.name} · {team.city}</option>)}
          </select></label>
          {franchiseMode === "CUSTOM" && <>
            <label>Custom franchise name<input value={customFranchiseName} onChange={(e) => setCustomFranchiseName(e.target.value)} placeholder="e.g. Bengaluru Blazers"/></label>
            <label>Home city<input value={customFranchiseCity} onChange={(e) => setCustomFranchiseCity(e.target.value)} placeholder="e.g. Bengaluru"/></label>
          </>}
        </div>
        <div className="franchise-preview"><span className="team-mark">{getFranchisesForSeason(seasonYear).find((team) => team.id === selectedHistoricalFranchiseId)?.name.split(" ").map((word) => word[0]).join("")}</span><div><strong>{franchiseMode === "CUSTOM" ? (customFranchiseName.trim() || "Your custom franchise") : getFranchisesForSeason(seasonYear).find((team) => team.id === selectedHistoricalFranchiseId)?.name}</strong><small>{franchiseMode === "CUSTOM" ? `Replaces ${getFranchisesForSeason(seasonYear).find((team) => team.id === selectedHistoricalFranchiseId)?.name} in ${seasonYear}` : `Competing in IPL ${seasonYear}`}</small></div></div>
        <div className="rules-grid culture-setup-grid">
          <label>Franchise culture<select aria-label="Franchise culture" value={cultureArchetype} onChange={(event) => setCultureArchetype(event.target.value as FranchiseCultureArchetype)}>
            <option value="BALANCED">Balanced builder</option>
            <option value="WIN_NOW">Win now</option>
            <option value="YOUTH_DEVELOPMENT">Youth development</option>
            <option value="BOWLING_FIRST">Bowling first</option>
            <option value="ROLE_FLEXIBILITY">Flexible roster</option>
          </select><small>Simulation archetype only. It does not represent a real IPL franchise private strategy or staff preferences.</small></label>
        </div>
        <div className="rules-grid governance-setup-grid">
          <label>Leadership and decision model<select aria-label="Leadership and decision model" value={governanceModel} onChange={(event) => setGovernanceModel(event.target.value as LeadershipGovernanceModel)}>
            <option value="OWNER_LED">Owner-led</option>
            <option value="BOARD_OVERSIGHT">Board oversight</option>
            <option value="DIRECTOR_LED">Director-led</option>
            <option value="COACH_LED">Coach-led</option>
          </select><small>Fictional role-based governance. These are role placeholders, not real IPL staff identities.</small></label>
        </div>
        <div className="rules-grid staff-budget-setup-grid">
          <label>Staff budget per franchise (₹ crore)<input aria-label="Staff budget per franchise in crore" type="number" min="1" max="100" step="0.5" value={initialStaffBudgetCr} onChange={(event) => setInitialStaffBudgetCr(Number(event.target.value))}/><small>Separate simulation budget for coaches, analysts and scouts; not deducted from the player auction purse.</small></label>
        </div>
        <div className="section-heading rules-heading"><div><p className="eyebrow">02 / YOUR RULESET</p><h2>Make the signing window yours</h2></div></div>
        <div className="rules-grid purse-setup-grid">
          <label>Starting purse per franchise (₹ crore)<input aria-label="Starting purse per franchise in crore" type="number" min="1" max="1000" step="1" value={initialPurseCr} onChange={(e) => setInitialPurseCr(Number(e.target.value))}/><small>Season defaults: ₹120 Cr (2025), ₹125 Cr (2026), ₹130 Cr (2027). Older seasons use an editable ₹120 Cr simulation default.</small></label>
        </div>
        <div className="rules-grid">
          <label>Maximum pre-auction signings<input aria-label="Maximum pre-auction signings" type="number" min="0" max="15" value={rules.maxSigningsPerFranchise} onChange={(e) => setRules({ ...rules, maxSigningsPerFranchise: Number(e.target.value) })}/><small>Not fixed to five. Choose any cap from 0 to 15.</small></label>
          <label>Maximum contract length<select value={rules.maxContractYears} onChange={(e) => setRules({ ...rules, maxContractYears: Number(e.target.value) })}><option value="1">1 year</option><option value="2">2 years</option><option value="3">3 years</option><option value="4">4 years</option><option value="5">5 years</option></select></label>
          <label>Offer lifetime (rounds)<input aria-label="Offer lifetime rounds" type="number" min="1" max="10" value={rules.offerLifetimeRounds} onChange={(e) => setRules({ ...rules, offerLifetimeRounds: Number(e.target.value) })}/></label>
          <label>Maximum counteroffers<input aria-label="Maximum counteroffers" type="number" min="0" max="5" value={rules.maximumCounterRounds} onChange={(e) => setRules({ ...rules, maximumCounterRounds: Number(e.target.value) })}/></label>
          <label>Minimum offer (lakh)<input aria-label="Minimum offer lakh" type="number" min="1" value={rules.minimumOfferLakhs} onChange={(e) => setRules({ ...rules, minimumOfferLakhs: Number(e.target.value) })}/></label>
          <label>Maximum offer (lakh)<input aria-label="Maximum offer lakh" type="number" min="1" value={rules.maximumOfferLakhs} onChange={(e) => setRules({ ...rules, maximumOfferLakhs: Number(e.target.value) })}/></label>
        </div>
        <label className="toggle"><input type="checkbox" checked={rules.allowCustomPlayer} onChange={(e) => setRules({ ...rules, allowCustomPlayer: e.target.checked })}/> Allow one custom-created player in this career</label>
        {getVenueRegistryForSeason(seasonYear) ? <section className="panel venue-context-setup" data-testid="venue-context-setup">
          <p className="eyebrow">SEASON CONTEXT</p>
          <h2>Venue and pitch context</h2>
          <label>Simulation venue<select aria-label="Simulation venue" value={selectedVenueId} onChange={(e) => setSelectedVenueId(e.target.value)}>
            {getVenueRegistryForSeason(seasonYear)!.venues.map((venue) => <option key={venue.id} value={venue.id}>{venue.displayName} · {venue.city}{venue.identityStatus === "CITY_ONLY" ? " · city identity only" : ""}</option>)}
          </select></label>
          <p className="muted">The 2026 venue registry is grounded in official IPL schedules and BCCI venue records. Pitch priors remain broad and uninformative until venue-specific match evidence is reconciled; generated match-day conditions are seeded simulation samples, not observed facts.</p>
        </section> : <p className="footnote" data-testid="venue-context-unavailable">No verified season venue registry is bundled for IPL {seasonYear}; venue context is omitted rather than guessed.</p>}

        <button className="primary" onClick={startCareer}>Create career <span>→</span></button>
      </section>
      {message && <p className="toast" role="status">{message}</p>}
      <p className="footnote">The 2026 real-player roster is bundled. Historical season pools and complete scorecards become available after the Cricsheet import. Career saves stay in this browser.</p>
      {error && <p className="alert error" role="alert">{error}</p>}
    </main>
  );

  if (market.phase === "CLOSED" && showAuctionRoom) return (
    <AuctionRoom
      careerId={careerId}
      season={seasonYear}
      userFranchiseId={userFranchiseId}
      franchises={Object.values(market.franchises).map((team) => ({
        id: team.id,
        displayName: team.displayName,
        purseLakhs: getFranchiseSigningSummary(market, team.id).availablePurseLakhs,
        ...(team.cultureProfile ? { cultureProfile: team.cultureProfile } : {}),
      }))}
      onExit={() => setShowAuctionRoom(false)}
    />
  );

  if (market.phase === "CLOSED") return (
    <main className="shell">
      <header className="topbar"><span className="eyebrow">CAREER / PRE-AUCTION</span><span className="save-state">{saved ? "● Saved locally" : "Saving…"}</span></header>
      <section className="hero compact"><p className="eyebrow">SIGNING WINDOW COMPLETE</p><h1>Your squad.<br/><em>Your strategy.</em></h1><p className="lede">The main auction hand-off is ready. Review your commitments before the next phase.</p></section>
      <section className="panel">
        <h2>{franchise?.displayName}</h2>
        <div className="summary-grid"><div><small>Signed players</small><strong>{franchise?.signedPlayerIds.length ?? 0} / {rules.maxSigningsPerFranchise}</strong></div><div><small>Committed purse</small><strong>{money(signingSummary?.committedPurseLakhs ?? 0)}</strong></div><div><small>Remaining purse</small><strong>{money(signingSummary?.availablePurseLakhs ?? 0)}</strong></div></div>
        <h3>Signed squad</h3>
        {franchise?.signedPlayerIds.map((id) => <p key={id}>{market.players[id]?.displayName} <span className="muted">· {market.players[id]?.role.replace("_", " ")}</span></p>)}
        <p className="success-note">Pre-auction phase complete. Your remaining purse is ready for the auction room.</p>
        <p className="muted">The first playable room is a fictional sandbox. Official player registration, nationality and retention data must be verified before connecting the real auction pool.</p>
        <button className="primary" onClick={() => setShowAuctionRoom(true)}>Launch auction sandbox →</button>
        <button className="secondary" onClick={() => { setMarket(null); setCareerId(""); setMessage(""); }}>Start a new career</button>
      </section>
    </main>
  );

  return (
    <main className="shell">
      <header className="topbar"><span className="eyebrow">CAREER / PRE-AUCTION</span><span className="save-state" aria-live="polite">{saved ? "● Saved locally" : "◌ Saving career…"}</span></header>
      <section className="market-heading">
        <div><p className="eyebrow">IPL {seasonYear} · RECRUITMENT WINDOW</p><h1>{franchise?.displayName ?? "Your franchise"}</h1><p className="lede">Build your core before the auction. Players have their own priorities; an offer is never a guarantee.</p><p className="culture-summary" data-testid="franchise-culture">Franchise culture · {franchise?.cultureProfile?.displayName ?? "Balanced builder"}</p><p className="governance-summary" data-testid="leadership-governance">Governance · {(franchise?.leadershipStructure?.governanceModel ?? "DIRECTOR_LED").replaceAll("_", " ")} · Recruitment: {getLeadershipAuthoritySummary(franchise?.leadershipStructure ?? createLeadershipStructure(userFranchiseId, "DIRECTOR_LED")).recruitment.map((role) => role.replaceAll("_", " ")).join(", ")}</p></div>
        <div className="purse-card"><small>AVAILABLE PURSE</small><strong>{money(signingSummary?.availablePurseLakhs ?? 0)}</strong><span>{signingSummary?.signedCount ?? 0} / {signingSummary?.signingLimit ?? 0} signings used</span></div>
      </section>
      {market.venueContext && <section className="panel venue-context-panel" data-testid="venue-context">
        <p className="eyebrow">SEASON VENUE CONTEXT · IPL {market.venueContext.seasonYear}</p>
        <h2>{market.venueContext.venueName}</h2>
        <p>{market.venueContext.city}, India · {market.venueContext.identityStatus === "CITY_ONLY" ? "City-level identity only" : "Venue identity sourced"}</p>
        <p>Pitch prior: neutral and broad · zero venue-specific observations in this build.</p>
        <p>Seeded simulation preview — batting ease {(market.venueContext.generatedConditions.battingEaseBps / 100).toFixed(1)}%, pace assistance {(market.venueContext.generatedConditions.paceAssistanceBps / 100).toFixed(1)}%, spin assistance {(market.venueContext.generatedConditions.spinAssistanceBps / 100).toFixed(1)}%, bounce {(market.venueContext.generatedConditions.bounceBps / 100).toFixed(1)}%.</p>
        <small>These values are reproducible simulation samples from broad priors, not measured pitch ratings or a forecast.</small>
      </section>}
      <section className="panel staff-panel" data-testid="staff-management">
        <div className="section-heading"><div><p className="eyebrow">FRANCHISE OPERATIONS</p><h2>Staff recruitment and contracts</h2></div><span className="tag">SIMULATED STAFF MARKET</span></div>
        <p className="muted">Recruit fictional specialist staff. Contracts commit the separate staff budget for their full term; staffing authority follows your selected governance model.</p>
        <p data-testid="staff-budget">Staff budget: {money(staffSummary?.budgetLakhs ?? 0)} · Committed: {money(staffSummary?.committedBudgetLakhs ?? 0)} · Remaining: {money(staffSummary?.remainingBudgetLakhs ?? 0)}</p>
        <div className="rules-grid staff-hire-grid">
          <label>Staff candidate<select aria-label="Staff candidate" value={selectedStaffCandidateId} onChange={(event) => {
            setSelectedStaffCandidateId(event.target.value);
            const candidate = staffMarket?.candidates[event.target.value];
            if (candidate) setStaffAnnualSalaryLakhs(candidate.askingSalaryLakhs);
          }}>
            {availableStaffCandidates.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.displayName} · {STAFF_ROLE_LABELS[candidate.role]} · Skill {candidate.primarySkillBps} bps · Ask {money(candidate.askingSalaryLakhs)}</option>)}
          </select></label>
          <label>Annual salary (₹ lakh)<input aria-label="Annual staff salary in lakh" type="number" min="1" step="1" value={staffAnnualSalaryLakhs} onChange={(event) => setStaffAnnualSalaryLakhs(Number(event.target.value))}/></label>
          <label>Contract length<select aria-label="Staff contract years" value={staffContractYears} onChange={(event) => setStaffContractYears(Number(event.target.value))}><option value="1">1 season</option><option value="2">2 seasons</option><option value="3">3 seasons</option></select></label>
          <label>Staffing authority<select aria-label="Staffing authority" value={staffActorRole} onChange={(event) => setStaffActorRole(event.target.value as LeadershipRole)}>
            {staffingAuthorityRoles.map((role) => <option key={role} value={role}>{role.replaceAll("_", " ")}</option>)}
          </select></label>
        </div>
        <button className="primary" data-testid="hire-staff" onClick={hireSelectedStaff} disabled={!selectedStaffCandidateId || !staffSummary || staffAnnualSalaryLakhs <= 0}>Hire selected staff member</button>
        <div className="staff-contract-list"><h3>Active staff contracts</h3>
          {Object.values(staffMarket?.contracts ?? {}).map((contract) => <p data-testid="staff-contract" key={contract.id}><strong>{contract.displayName}</strong> · {STAFF_ROLE_LABELS[contract.role]} · {money(contract.annualSalaryLakhs)} / season · {contract.contractYears} seasons</p>)}
          {(!staffMarket || Object.keys(staffMarket.contracts).length === 0) && <p className="muted">No staff contracts signed yet.</p>}
        </div>
      </section>
      <section className="panel dynamics-panel" data-testid="team-dynamics">
        <div className="section-heading"><div><p className="eyebrow">PEOPLE & CULTURE</p><h2>Team morale and relationships</h2></div><span className="tag">SIMULATED DYNAMICS</span></div>
        <p className="muted">Morale, trust and chemistry are simulation baselines that respond to management actions. They do not claim to measure real people or predict match performance.</p>
        <div className="summary-grid">
          <div><small>Team members</small><strong>{teamDynamicsSummary?.memberCount ?? 0}</strong></div>
          <div><small>Average morale</small><strong data-testid="team-morale">{teamDynamicsSummary?.averageMoraleBps == null ? "—" : (teamDynamicsSummary.averageMoraleBps / 100).toFixed(1) + "%"}</strong></div>
          <div><small>Average chemistry</small><strong>{teamDynamicsSummary?.averageChemistryBps == null ? "—" : (teamDynamicsSummary.averageChemistryBps / 100).toFixed(1) + "%"}</strong></div>
          <div><small>Average trust</small><strong>{teamDynamicsSummary?.averageTrustBps == null ? "—" : (teamDynamicsSummary.averageTrustBps / 100).toFixed(1) + "%"}</strong></div>
          <div><small>Average tension</small><strong>{teamDynamicsSummary?.averageTensionBps == null ? "—" : (teamDynamicsSummary.averageTensionBps / 100).toFixed(1) + "%"}</strong></div>
        </div>
        <button className="primary" data-testid="team-meeting" onClick={holdTeamMeeting} disabled={!teamDynamicsSummary?.teamMeetingAvailable}>Hold team meeting</button>
        <div className="staff-contract-list"><h3>Team members</h3>
          {Object.values(teamDynamics?.members ?? {}).map((member) => <p data-testid="team-member" key={member.id}><strong>{member.displayName}</strong> · {member.role} · Morale {(member.moraleBps / 100).toFixed(1)}%</p>)}
        </div>
        <div className="staff-contract-list"><h3>Relationships</h3>
          {Object.values(teamDynamics?.relationships ?? {}).map((relationship) => {
            const memberA = teamDynamics?.members[relationship.memberAId];
            const memberB = teamDynamics?.members[relationship.memberBId];
            const mediated = teamDynamics?.mediatedRelationshipIds.includes(relationship.id) ?? false;
            return <div data-testid="team-relationship" key={relationship.id}>
              <p><strong>{memberA?.displayName ?? relationship.memberAId}</strong> ↔ <strong>{memberB?.displayName ?? relationship.memberBId}</strong></p>
              <p>Trust {(relationship.trustBps / 100).toFixed(1)}% · Chemistry {(relationship.chemistryBps / 100).toFixed(1)}% · Tension {(relationship.tensionBps / 100).toFixed(1)}%</p>
              <button className="secondary" onClick={() => mediateTeamRelationship(relationship.id)} disabled={mediated}>{mediated ? "Mediated" : "Mediate relationship"}</button>
            </div>;
          })}
          {(!teamDynamics || Object.keys(teamDynamics.relationships).length === 0) && <p className="muted">Relationships appear as players and staff join the franchise.</p>}
        </div>
      </section>
      <section className="panel development-panel" data-testid="player-development">
        <div className="section-heading"><div><p className="eyebrow">PLAYER PATHWAY</p><h2>Coaching and development</h2></div><span className="tag">SIMULATED PROGRESSION</span></div>
        <p className="muted">Skill, potential, fatigue and training gains are simulated values. Coaching quality influences progression; they are not official player ratings or guaranteed real-world outcomes.</p>
        {developmentProfiles.length === 0 ? <p className="muted">Sign a player in the pre-auction window to unlock individual training plans.</p> : <>
          <div className="rules-grid training-plan-grid">
            <label>Player<select aria-label="Development player" data-testid="development-player-select" value={selectedDevelopmentPlayerId} onChange={(event) => setSelectedDevelopmentPlayerId(event.target.value)}>
              {developmentProfiles.map((profile) => <option key={profile.playerId} value={profile.playerId}>{market?.players[profile.playerId]?.displayName ?? profile.playerId}</option>)}
            </select></label>
            <label>Training focus<select aria-label="Training focus" value={trainingFocus} onChange={(event) => setTrainingFocus(event.target.value as DevelopmentFocus)}>
              <option value="BATTING">Batting</option><option value="BOWLING">Bowling</option><option value="FIELDING">Fielding</option><option value="FITNESS">Fitness</option><option value="MENTAL">Mental skills</option>
            </select></label>
            <label>Intensity<select aria-label="Training intensity" value={trainingIntensity} onChange={(event) => setTrainingIntensity(event.target.value as TrainingIntensity)}>
              <option value="LOW">Low</option><option value="BALANCED">Balanced</option><option value="HIGH">High</option>
            </select></label>
            <label>Assigned coach<select aria-label="Training coach" value={selectedTrainingCoachId} onChange={(event) => setSelectedTrainingCoachId(event.target.value)}>
              <option value="">No assigned coach</option>
              {trainingCoaches.map((contract) => <option key={contract.candidateId} value={contract.candidateId}>{contract.displayName} · {STAFF_ROLE_LABELS[contract.role]}</option>)}
            </select></label>
          </div>
          <div className="summary-grid" data-testid="development-profile">
            <div><small>Batting</small><strong data-testid="development-batting">{developmentSummary ? (developmentSummary.profile.attributes.BATTING / 100).toFixed(1) + "%" : "—"}</strong></div>
            <div><small>Bowling</small><strong>{developmentSummary ? (developmentSummary.profile.attributes.BOWLING / 100).toFixed(1) + "%" : "—"}</strong></div>
            <div><small>Fielding</small><strong>{developmentSummary ? (developmentSummary.profile.attributes.FIELDING / 100).toFixed(1) + "%" : "—"}</strong></div>
            <div><small>Fitness</small><strong>{developmentSummary ? (developmentSummary.profile.attributes.FITNESS / 100).toFixed(1) + "%" : "—"}</strong></div>
            <div><small>Mental</small><strong>{developmentSummary ? (developmentSummary.profile.attributes.MENTAL / 100).toFixed(1) + "%" : "—"}</strong></div>
            <div><small>Fatigue</small><strong data-testid="development-fatigue">{developmentSummary ? (developmentSummary.profile.fatigueBps / 100).toFixed(1) + "%" : "—"}</strong></div>
            <div><small>Morale</small><strong>{developmentSummary ? (developmentSummary.profile.moraleBps / 100).toFixed(1) + "%" : "—"}</strong></div>
            <div><small>Sessions remaining</small><strong data-testid="development-sessions">{developmentSummary?.remainingSessions ?? "—"}</strong></div>
          </div>
          <button className="primary" data-testid="training-session" onClick={runPlayerTraining} disabled={!developmentSummary || developmentSummary.remainingSessions === 0 || developmentSummary.profile.fatigueBps >= 9_000 || developmentSummary.profile.attributes[trainingFocus] >= developmentSummary.profile.potential[trainingFocus]}>Run training session</button>
        </>}
      </section>
      <div className="workspace">
        <section className="panel market-panel">
          <div className="section-heading"><div><p className="eyebrow">THE PLAYER MARKET</p><h2>Season player pool</h2></div><span className="tag">{players.length} PLAYERS</span></div>
          <div className="data-warning"><span>!</span><div><strong>Real IPL player records</strong>{players.length} season-scoped player records loaded · {players.filter((player) => player.seasonStats).length} with sourced batting/bowling aggregates. This is a season participant pool, not a historical auction-registration or free-agent list; availability is simulated. Auction valuations are game estimates, not historical sale prices. {players.some((player) => !player.seasonStats) ? "Run the Cricsheet import to add full season scorecards and unlock older seasons." : "Season scorecards are available for this player pool."}</div></div>
          <div className="player-discovery-controls" aria-label="Player search and filters">
            <label className="player-search">Search players<input type="search" value={playerSearch} onChange={(e) => setPlayerSearch(e.target.value)} placeholder="Search name, team or role…" /></label>
            <label>Role<select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}><option value="ALL">All roles</option><option value="BATTER">Batter</option><option value="BOWLER">Bowler</option><option value="ALL_ROUNDER">All-rounder</option><option value="WICKET_KEEPER">Wicket keeper</option><option value="UNCLASSIFIED">Unclassified</option></select></label>
            <label>Team<select value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)}><option value="ALL">All teams</option>{teamOptions.map((team) => <option key={team} value={team}>{team}</option>)}<option value="UNASSIGNED">Team not listed</option></select></label>
            <label>Data<select value={statsFilter} onChange={(e) => setStatsFilter(e.target.value)}><option value="ALL">All records</option><option value="WITH_STATS">With scorecards</option><option value="WITHOUT_STATS">Without scorecards</option></select></label>
            <label>Sort by<select value={playerSort} onChange={(e) => setPlayerSort(e.target.value)}><option value="NAME">Name A–Z</option><option value="MATCHES">Most matches</option><option value="RUNS">Most runs</option><option value="WICKETS">Most wickets</option><option value="VALUE_HIGH">Highest estimate</option><option value="VALUE_LOW">Lowest estimate</option></select></label>
            <button type="button" className="filter-reset" onClick={() => { setPlayerSearch(""); setRoleFilter("ALL"); setTeamFilter("ALL"); setStatsFilter("ALL"); setPlayerSort("NAME"); }}>Reset</button>
          </div>
          <div className="player-results-meta"><strong>{filteredPlayers.length}</strong> of {players.length} players <span>· Filters combine across categories</span></div>
          <div className="player-list">
            {filteredPlayers.length === 0 && <p className="empty-results">No players match those filters. Try clearing one or more filters.</p>}
            {filteredPlayers.map((player) => <button key={player.id} type="button" className={selectedPlayerId === player.id ? "player-row selected" : "player-row"} onClick={() => { setSelectedPlayerId(player.id); setSalary(player.expectedSalaryLakhs); }}>
              <span className="avatar">{player.displayName.split(" ").map((part) => part[0]).join("")}</span><span className="player-info"><strong>{player.displayName}</strong><small>{roleLabel(player.role)} · {player.seasonMatches ?? 0} matches{(player.teams?.length ? player.teams.join(" / ") : player.team) ? ` · ${player.teams?.length ? player.teams.join(" / ") : player.team}` : ""} · Game estimate {money(player.expectedSalaryLakhs)}</small></span><span className="arrow">↗</span>
            </button>)}
          </div>
          <div className="player-detail">
            <p className="eyebrow">PLAYER PROFILE</p><h3>{selectedPlayer?.displayName}</h3>
            <p className="muted">{selectedPlayer ? roleLabel(selectedPlayer.role) : ""}{selectedPlayerTeams.length ? ` · ${selectedPlayerTeams.join(" / ")}` : ""} · {selectedPlayer?.seasonMatches ?? 0} IPL {seasonYear} appearances</p>
            {selectedPlayer?.seasonStats ? <div className="real-stat-grid">
              <span><small>Runs</small><b>{selectedPlayer.seasonStats.batting.runs}</b></span>
              <span><small>Batting average</small><b>{statValue(selectedPlayer.seasonStats.batting.average)}</b></span>
              <span><small>Strike rate</small><b>{statValue(selectedPlayer.seasonStats.batting.strikeRate)}</b></span>
              <span><small>4s / 6s</small><b>{selectedPlayer.seasonStats.batting.fours} / {selectedPlayer.seasonStats.batting.sixes}</b></span>
              <span><small>50s / 100s</small><b>{selectedPlayer.seasonStats.batting.fifties} / {selectedPlayer.seasonStats.batting.hundreds}</b></span>
              <span><small>Wickets</small><b>{selectedPlayer.seasonStats.bowling.wickets}</b></span>
              <span><small>Bowling economy</small><b>{statValue(selectedPlayer.seasonStats.bowling.economy)}</b></span>
              <span><small>Best bowling</small><b>{selectedPlayer.seasonStats.bowling.bestFigures ? `${selectedPlayer.seasonStats.bowling.bestFigures.wickets}/${selectedPlayer.seasonStats.bowling.bestFigures.runs}` : "—"}</b></span>
            </div> : <p className="muted stats-missing">Real player identity and season appearances are loaded. Batting and bowling scorecards are not imported yet; run <code>npm run data:import:cricsheet</code> to populate the statistics.</p>}
            <p className="source-note">{selectedPlayer?.seasonStats ? `Statistics source: ${selectedPlayer.seasonStats.source}.` : "2026 roster metadata: openIPL, derived from Cricsheet (CC BY 4.0)."} Role basis: {selectedPlayer?.roleBasis === "VERIFIED_SOURCE" ? "sourced roster metadata" : "season-statistical estimate"}. Market valuation is simulated.</p>
            <div className="detail-stats"><span><small>Game valuation</small><b>{money(selectedPlayer?.expectedSalaryLakhs ?? 0)}</b></span><span><small>Preferred term</small><b>{selectedPlayer?.preferredContractYears} years</b></span></div>
            <div className="offer-form">
              <label>Offer salary (lakh)<input type="number" min={rules.minimumOfferLakhs} max={rules.maximumOfferLakhs} value={salary} onChange={(e) => setSalary(Number(e.target.value))}/></label>
              <label>Contract<select value={contractYears} onChange={(e) => setContractYears(Number(e.target.value))}>{Array.from({ length: rules.maxContractYears }, (_, i) => <option key={i+1} value={i+1}>{i+1} year{i ? "s" : ""}</option>)}</select></label>
              <label>Promised role<select value={promisedRole} onChange={(e) => setPromisedRole(e.target.value as typeof promisedRole)}><option value="CORE">Core player</option><option value="ROTATION">Rotation</option><option value="DEVELOPMENT">Development</option></select></label>
              <button className="primary full" onClick={submitUserOffer} disabled={!selectedPlayer || !franchise || franchise.signedPlayerIds.length >= rules.maxSigningsPerFranchise}>Submit offer</button>
              <button className="text-button" onClick={addRivalInterest}>＋ Simulate rival interest</button>
              <button className="secondary full" onClick={resolvePlayer}>Resolve player's decision</button>
            </div>
            {counter && <div className="counter-box"><strong>Player counteroffer</strong><p>{money(counter.counterTerms?.salaryLakhs ?? counter.terms.salaryLakhs)} · {counter.counterTerms?.contractYears ?? counter.terms.contractYears} years</p><button className="primary full" onClick={() => acceptCounter(counter.id)}>Accept counteroffer</button></div>}
            {selectedOffers.length > 0 && <div className="offer-history"><strong>Offers for this player</strong>{selectedOffers.map((offer) => <div key={offer.id} className="offer-line"><span>{market.franchises[offer.franchiseId]?.displayName}</span><span>{money(offer.terms.salaryLakhs)}</span><b>{offer.status}</b>{offer.franchiseId === userFranchiseId && active(offer.status) && <button onClick={() => runAction(() => withdrawOffer(market, offer.id), "Offer withdrawn.")}>Withdraw</button>}</div>)}</div>}
          </div>
        </section>
        <aside className="side-column">
          {rules.allowCustomPlayer && <section className="panel custom-panel"><p className="eyebrow">YOUR CREATION</p><h2>Create a player</h2>{market.customPlayerCreated ? <p className="success-note">Your custom player has entered this career's market.</p> : <>
            <p className="muted">One custom player per career. Attribute budget: {rules.customPlayerAttributeBudget} points.</p>
            <label>Player name<input value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="Enter a name"/></label>
            <label>Age<input type="number" min="16" max="45" value={customAge} onChange={(e) => setCustomAge(Number(e.target.value))}/></label>
            <label>Role<select value={customRole} onChange={(e) => setCustomRole(e.target.value as typeof customRole)}><option value="ALL_ROUNDER">All-rounder</option><option value="BATTER">Batter</option><option value="BOWLER">Bowler</option><option value="WICKET_KEEPER">Wicket keeper</option></select></label>
            <label>Batting attribute · {batting}<input type="range" min="0" max={rules.maximumPlayerAttribute} value={batting} onChange={(e) => setBatting(Number(e.target.value))}/></label>
            <label>Bowling attribute · {bowling}<input type="range" min="0" max={rules.maximumPlayerAttribute} value={bowling} onChange={(e) => setBowling(Number(e.target.value))}/></label>
            <div className={batting + bowling > rules.customPlayerAttributeBudget ? "budget warning" : "budget"}><span>Attribute points used</span><strong>{batting + bowling} / {rules.customPlayerAttributeBudget}</strong></div>
            <label>Expected salary (lakh)<input type="number" min={rules.minimumOfferLakhs} max={rules.maximumOfferLakhs} value={customSalary} onChange={(e) => setCustomSalary(Number(e.target.value))}/></label>
            <button className="secondary full" onClick={createPlayer} disabled={!customName.trim() || batting + bowling > rules.customPlayerAttributeBudget}>Add custom player to market</button>
          </>}</section>}
          <section className="panel summary-panel"><p className="eyebrow">FRANCHISE LEDGER</p><h2>Signing position</h2><div className="ledger"><span>Committed</span><strong>{money(signingSummary?.committedPurseLakhs ?? 0)}</strong></div><div className="ledger"><span>Reserved in offers</span><strong>{money(signingSummary?.reservedPurseLakhs ?? 0)}</strong></div><div className="ledger"><span>Remaining available</span><strong>{money(signingSummary?.availablePurseLakhs ?? 0)}</strong></div><div className="ledger"><span>Signing slots</span><strong>{Math.max(0, (signingSummary?.signingLimit ?? 0) - (signingSummary?.signedCount ?? 0))}</strong></div></section>
          <section className="panel phase-panel"><p className="eyebrow">NEXT PHASE</p><h2>Enter the auction</h2><p className="muted">{unresolved ? "Resolve, withdraw or let active offers expire before closing this window." : "All offers are settled. You can now lock the signing window."}</p><button className="secondary full" onClick={() => runAction(() => advanceNegotiationRound(market), "Negotiation round advanced. Expired offers have been released.")}>Advance negotiation round</button><button className="primary full" disabled={unresolved} onClick={closeWindow}>Close signing window →</button></section>
        </aside>
      </div>
      {message && <p className="toast" role="status">{message}</p>}
      {error && <p className="alert error" role="alert">{error}</p>}
      <p className="footnote">IPL {seasonYear} · {franchiseMode === "CUSTOM" ? `Custom replacement for ${replacedFranchiseId ?? "selected franchise"}` : "Historical franchise"} · real IPL player pool · local-first career save {saved ? "is up to date" : "is syncing"}</p>
    </main>
  );
}
