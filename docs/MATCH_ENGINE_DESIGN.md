# Interactive Ball-by-Ball Match Engine

**Version:** 1.0  
**Status:** Product direction agreed; rules and balance require cricket-domain review  
**Last reviewed:** 2026-12-05

## 1. Product promise

Matches are a **tactical strategy game played delivery by delivery**. The user is not a spectator waiting for an automatic scorecard. They read the match, form a hypothesis about the opponent, choose a plan, make or approve tactical decisions, observe consequences and adapt.

The engine must never silently convert a match into an unattended auto-simulation. The user may delegate execution of an approved plan, but delegation is a control choice and the match must pause at visible checkpoints.

## 2. Two match-control modes

### Play Ball by Ball
The user is actively involved in each delivery where their role has authority.

When batting, the user can choose:
- intent: defend, rotate strike, balanced, attack, or all-out;
- shot family / scoring option appropriate to batter skill and delivery context;
- target area or scoring zone;
- risk tolerance and response to the current bowler/field;
- whether to preserve a batter, take a calculated risk, or target a matchup.

When bowling/captaining, the user can choose:
- bowler and spell/over plan;
- line, length and delivery family (pace, swing, seam, spin, variation);
- target batter weakness or scoring area to deny;
- field placement / fielding emphasis within legal rules;
- defensive, containment, wicket-taking or matchup strategy.

The game should not demand an unrealistic number of taps for cosmetic micro-choices. Present a concise tactical decision with meaningful trade-offs, contextual recommendations and an optional advanced detail layer.

### Proceed with Plan
Before the match, or at a pause point, the user can create/review a plan and choose **Proceed with Plan**.

A plan can include:
- batting order, roles and phase-based batting intent;
- batter-specific matchup instructions and risk limits;
- bowling rotation, spell allocation and phase plans;
- bowler-specific line/length/variation targets;
- field templates and situational adjustments;
- substitution/Impact Player choices where the selected ruleset supports them;
- triggers that pause execution for user review.

The plan executor is not a second simulator. It generates ordinary tactical commands and sends them through the exact same delivery resolver used in Play Ball by Ball.

Execution proceeds only to the next configured checkpoint, such as:
- end of the current delivery/over;
- wicket, boundary or other major event;
- a new batter or bowler entering;
- a phase transition or tactical matchup change;
- a plan trigger being met;
- a resource/legality constraint;
- an explicit user pause.

The user can inspect the event, change the plan, take direct control or proceed again. A clear match-control indicator must show whether the game is under direct control or following a plan.

## 3. Match preparation and initial plan

Before the toss and/or innings, show:
- opponent strengths and known/estimated weaknesses from available scouting;
- likely batting/bowling combinations and role matchups;
- venue dimensions and boundary asymmetry;
- pitch report with uncertainty and zones (pace/bounce, seam, turn, grip, wear);
- weather, humidity, wind and dew outlook where supported;
- squad fitness, workload, injuries, confidence and recent form;
- tactical objective and risk posture for the innings.

The player can prepare a match plan, choose a template, edit it, or start with a simple balanced default. The game must offer both **Play Ball by Ball** and **Proceed with Plan** as explicit choices. A user who chooses plan execution can still intervene at checkpoints.

## 4. Delivery decision and resolution loop

Each legal or illegal delivery follows a state transition:

1. Read current innings/match state and active batter, bowler, field, ball, pitch and conditions.
2. Gather the user's tactical command or the plan executor's command.
3. Validate command against ruleset, batter/bowler capabilities, remaining resources and legal field restrictions.
4. Calculate a contextual outcome estimate and uncertainty range.
5. Resolve the delivery with isolated seeded randomness and matchup/condition factors.
6. Apply runs, extras, wicket, strike, over/ball count and any special rules.
7. Update temporary player states, pitch/ball state and tactical observations.
8. Emit an immutable delivery event with inputs, contributing factors and outcome.
9. Check plan triggers, innings transitions and user pause conditions.
10. Present a concise explanation and next decision.

The engine must model no-ball/wide/bye/leg-bye and other configured extras correctly. Illegal deliveries do not advance the legal-ball count. Rules are versioned and season-specific.

## 5. Pitch, venue and environment

A pitch is not one static label such as "batting friendly". Model attributes with bounded ranges and, where useful, spatial zones:
- pace off the surface;
- bounce and bounce consistency;
- seam movement;
- swing assistance from atmosphere;
- turn and grip;
- wear/roughness and deterioration over innings;
- moisture and drying;
- two-paced/variable bounce behaviour.

Venue and match context include:
- boundary dimensions and asymmetry;
- outfield speed;
- altitude where relevant;
- weather, humidity, wind and cloud;
- dew and ball wetness;
- ball age/condition where the ruleset supports it.

The pitch can evolve as play progresses. Each delivery can affect wear only within plausible, calibrated limits. The pitch report is an estimate; scouting/ground staff quality can improve information but not reveal certainty. Use the actual zone and delivery interaction, not a single global pitch multiplier.

## 6. Player skill, weakness and form

Keep these concepts distinct:

1. **Underlying ability:** persistent skill attributes (e.g. against pace/spin, short/full length, line, movement, power, placement, control, variations, accuracy).
2. **Known weaknesses:** specific vulnerabilities with evidence and confidence; some are discovered through scouting or match observation.
3. **Season form:** longer-term recent performance trend entering the match.
4. **Pre-match readiness:** fitness, workload, injury, morale, confidence and preparation.
5. **In-match rhythm/form:** temporary state that changes during the match, not a permanent rating.

In-match state can include:
- batter timing/rhythm, confidence, composure and pressure response;
- bowler control, rhythm, confidence and fatigue;
- fielding alertness, concentration and fatigue;
- partnership communication and batter familiarity where useful.

Form is multi-dimensional and contextual. A batter can be timing the ball well but under pressure; a bowler can have strong control but be fatigued; a player can enter in good season form but struggle on a turning surface. A boundary, dot-ball sequence, beaten edge, wicket, dropped catch, long spell, successful plan or tactical mistake may shift temporary state within bounded limits. Do not use a single unexplained "form %" to decide outcomes.

## 7. Weakness discovery and adaptation

- The user begins with incomplete information.
- Scouting reports provide estimates and confidence, not perfect hidden ratings.
- Delivery events create evidence: repeated mistimed shots against short balls, difficulty against left-arm spin, trouble with movement away, or a bowler losing control under pressure.
- Reports should distinguish observed evidence from inferred weakness.
- Opponents may adapt if the user repeats a predictable tactic.
- Adaptation must be gradual, explainable and imperfect; AI must not magically know hidden attributes.
- The user can change plans to exploit a revealed weakness or protect their own player.

## 8. Tactical feedback and fairness

Before a decision, show relevant cues (not every hidden variable): likely matchup advantage, pitch behaviour, field gap, risk and confidence band. After resolution, explain the main contributors without claiming a deterministic cause for a stochastic event.

Never guarantee a wicket because a weakness is targeted or guarantee a boundary because a batter has a skill advantage. Strong players can fail; weaker players can succeed. Calibration should make skill and good plans matter over many deliveries, not dictate every ball.

## 9. Event log, replay and persistence

Each delivery event should record:
- match/career/ruleset/engine version and event sequence;
- active players, bowler spell and field configuration;
- user/plan tactical command;
- pitch zone, environment and ball state;
- relevant player attributes and temporary states at decision time;
- seed stream identifier and reproducible draw context;
- outcome, extras, wicket and score transition;
- contributing factors and plan-trigger evaluation.

The career must save and resume at a legal pause point, including between balls and mid-over. Replays should read the recorded event stream; they must not depend on re-running a potentially changed engine.

## 10. AI and opposition

AI batters, bowlers and captains use the same action/decision interfaces and the same delivery resolver as the user. They have roles, plans, incomplete knowledge, tendencies, pressure responses and memory. AI decisions should be imperfect and explainable, not omniscient. Difficulty should tune decision quality and information, not secretly alter dice rolls.

## 11. MVP boundaries

The first tactical match prototype should include:
- one fictional venue with a small pitch profile;
- a limited set of batting intents and bowling plans;
- simple field templates;
- delivery-by-delivery resolution;
- wickets, runs, basic extras, strike rotation and over progression;
- temporary batter/bowler rhythm and fatigue;
- a manual mode and a plan-execution mode with visible pause points;
- event log and short explanation.

Defer advanced ball physics, full fielding animation, all weather systems, DLS, every historical law variation and 3D broadcast presentation until the core decision loop is fun and calibrated.

## 12. Acceptance criteria for a playable match slice

- [ ] User explicitly selects direct ball-by-ball control or plan execution.
- [ ] User can set a plan before play and choose Proceed with Plan.
- [ ] Plan execution pauses at configured events/checkpoints and can be overridden.
- [ ] Manual and plan modes use the same delivery resolver.
- [ ] Every delivery uses current player, pitch, field and match state.
- [ ] At least two meaningful batting and bowling decisions have visible trade-offs.
- [ ] Batter and bowler temporary form/rhythm can change during the innings.
- [ ] Weakness information is uncertain and can be learned from observed play.
- [ ] Pitch/conditions affect delivery outcomes in a documented, tested way.
- [ ] Delivery event log explains the main outcome contributors.
- [ ] Same seed, decisions and versions reproduce the same delivery event sequence.
- [ ] Career can save and resume between deliveries.
