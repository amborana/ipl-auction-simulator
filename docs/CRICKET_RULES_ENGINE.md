# Cricket rules engine

## Purpose

The simulator must apply cricket rules explicitly and reproducibly. Rules are not scattered UI conditionals, and an IPL rule must not silently become a universal cricket rule.

## Authority and precedence

1. **MCC Laws of Cricket** provide the base Laws.
2. **ICC playing conditions** modify the Laws for a specific international format or event.
3. **BCCI / IPL playing conditions** govern IPL matches and override the base Laws where they expressly modify them.
4. **A career's selected competition-season ruleset** is the executable configuration used by a match.

A ruleset must identify its competition, season, format, underlying MCC edition, playing-conditions document and source URLs. If the applicable historical document has not been verified, the ruleset must be marked unsupported; never silently apply the latest rules.

## Effective editions

- The IPL 2026 season uses the TATA IPL 2026 Match Playing Conditions and the MCC 2017 Code, 3rd Edition (2022) as the underlying Laws edition in force during that competition.
- MCC's 2017 Code, 4th Edition (2026) took effect on 1 October 2026. It must not be retroactively applied to IPL 2026, which was played earlier in the year.
- ICC Men's T20I playing conditions are a useful comparison, not a substitute for IPL playing conditions.
- No IPL 2027 profile is declared supported until its official playing conditions have been checked and versioned.

## Initial executable profile

prototype/src/domain/cricket/rulesets.ts currently contains only ipl-men-2026:
- 20 scheduled overs per innings
- 6 legal balls per over
- 4-over bowler limit
- 6-over powerplay
- 2 fast short-pitched deliveries per over

These are season/competition settings, not universal constants. Reduced-overs innings and exceptional bowling interruptions require additional rules and state transitions.

## Delivery accounting implemented

scoreDelivery accepts an already-adjudicated delivery and returns:
- batting-team runs
- penalty runs awarded to the fielding side separately
- legal bowling balls
- batter balls faced
- bowler-conceded runs
- total dismissals and bowler-credited dismissals

Accounting conventions in this layer:
- Wides and no-balls are not legal balls.
- A no-ball counts as a ball faced; a wide does not.
- Byes and leg-byes count as legal balls and are not charged to the bowler.
- Wides and no-balls are charged to the bowler.
- Retired hurt is not a wicket; run out and obstructing the field are dismissals but are not credited to the bowler.
- The caller supplies umpire decisions. This layer does not infer no-balls, wides, dead balls, or whether a dismissal is legally possible in the delivery context.

## Deliberate non-goals of this first vertical slice

This is not yet a complete umpire or match engine. In particular it does not yet implement:
- contextual dismissal legality (for example, no-ball and free-hit restrictions)
- strike changes, short runs, boundaries and overthrows
- dead-ball adjudication and penalty timing
- bowler quota / consecutive-over validation and incomplete-over handover
- powerplay fielder-position validation
- innings targets, rain/DLS, Impact Player, concussion replacements or Super Overs
- historical IPL season profiles

Those behaviours must be added as separate, tested domain transitions. Cricsheet imports are scorecard event data and do not encode every umpire decision needed to recreate a full live match.

## Sources

- MCC Laws of Cricket: https://www.lords.org/mcc/about-the-laws-of-cricket
- MCC 2017 Code, 4th Edition (2026): https://www.lords.org/getmedia/a4ef9f77-2a25-4f5b-a286-4601f08e6334/Laws-of-Cricket-2017-Code-4th-Edition-%282026%29_5.pdf
- ICC Playing Conditions: https://www.icc-cricket.com/about/cricket/rules-and-regulations/playing-conditions
- TATA IPL 2026 Match Playing Conditions: https://documents.iplt20.com/bcci/documents/1774265031558_TATA_IPL_2026_Match_Playing_Conditions.pdf

Always review the exact edition and effective date before changing a ruleset.
