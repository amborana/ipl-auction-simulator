# Team morale and relationship dynamics

## Purpose

Track explainable, bounded morale and relationship state for players and staff who join a career franchise. These are simulation values, not psychological assessments or claims about real people.

## Initial state

- Newly signed players and hired staff are registered as team members.
- Their starting morale is a transparent simulation baseline.
- Pairwise chemistry, trust and tension are generated deterministically from the career seed and member IDs.
- Relationship baselines are neutral simulated assumptions; no real-person chemistry or private relationships are inferred.

## Management actions

- A team meeting is available once per career state; automatic resets on season advancement are not implemented yet. It increases member morale and relationship trust and reduces tension by bounded amounts.
- Mediation is available once per relationship in the current career state. It increases trust and chemistry, reduces tension and modestly improves the two members' morale.
- Every member join, meeting and mediation is recorded in a sequenced event history.
- Values are clamped to 0–10,000 basis points and state changes use optimistic version checks.

## Evidence boundaries

This slice does not yet derive morale from match results, player form, public incidents, private personalities or real-world relationships. Match-performance-driven morale requires a reliable match engine and provenance-backed player context. Do not represent these values as actual human behaviour.
