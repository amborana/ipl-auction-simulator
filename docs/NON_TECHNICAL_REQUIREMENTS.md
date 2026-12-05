# Non-Technical Requirements for the Game

**Version:** 1.0  
**Last reviewed:** 2026-12-05

A game is not complete when the code compiles. It also needs rules knowledge, content, rights, art direction, audio, quality assurance, player research, community support and a release operation.

## 1. Cricket expertise
Required:
- IPL/T20 rules reviewer familiar with auction formats and season-specific rule changes.
- Cricket analyst to define player roles, attributes, matchups and tactical language.
- Coach/analyst review for batting/bowling plans, workload and player development.
- Clear ruleset source register with season, effective date and interpretation notes.

Deliverables: rules glossary, auction rules matrix, player-role taxonomy, match-event review guide and sign-off checklist.

## 2. Data research and editorial
Required:
- Player identity research and duplicate resolution.
- Verified historical statistics with source and period.
- Franchise, venue, tournament and season reference data.
- Editorial policy for unknown, disputed and estimated information.
- Dataset update cadence and changelog.

Do not use scraped or copied datasets without checking terms, licence and database rights. Build a fictional content pack to unblock prototype work.

## 3. Legal and rights
Required:
- Brand/trademark review for game title and marketing.
- Licence decision for IPL name, franchise marks, player names/likenesses, photos and official data.
- Music, sound-effect, voice and commentary rights.
- Privacy policy, terms, age rating, refund/payment compliance and platform policies.
- Contractor agreements and written asset ownership/licence records.

Keep a rights register. Every shipped asset must have a known source, owner, licence, attribution, territory and expiry/renewal conditions.

## 4. Art and visual identity
Required:
- Original game identity, logo and design language.
- UI art direction, typography and colour system.
- Fictional franchise crests/kit patterns if official marks are unavailable.
- Player avatar style and generation rules.
- Icons, empty states, badges, stadium/environment art only where needed.
- Asset naming, dimensions, formats and compression standards.

Do not create a 3D pipeline before the management UI and core loop are validated.

## 5. Audio and narrative
Required later:
- Original sound identity and licensed ambience.
- Distinct original commentary personas if commentary is approved.
- Pronunciation guide for player names and places where rights allow.
- Text tone guide for event summaries, inbox, news and board messages.
- Accessibility captions and volume controls.

No unauthorised voice cloning or broadcast audio reuse.

## 6. User research and community
Before expanding scope:
- Recruit 8–12 target players for discovery interviews.
- Test a clickable auction flow with at least 5 users.
- Observe whether players understand valuation, purse and squad-gap feedback.
- Maintain feedback log and prioritised usability issues.
- Establish a small closed-playtest group with consent and clear build notes.

## 7. QA and game balance
QA needs:
- Device/browser matrix (desktop, Android browser, small screen).
- Save/load, offline/reload and import/export test plan.
- Auction boundary and invalid-state scenarios.
- Multi-season progression, retirement and roster edge cases.
- Simulation distribution and fairness review.
- Accessibility, localisation and performance checks.
- Regression saves representing old schema versions.

Human playtesting is essential; passing unit tests does not prove a fun or believable game.

## 8. Production and operations
Required:
- Product owner / decision-maker.
- Game designer and cricket domain reviewer (may be part-time).
- Engineering owner.
- Art/audio contractors or asset creator.
- QA/playtest coordinator.
- Legal/licensing advisor before commercial use.
- Release manager and player-support owner for public launch.

For a solo prototype, one person can cover several roles, but the responsibilities still need explicit checklists.

## 9. Marketing and distribution
Required before launch:
- Positioning and store-page promise that matches actual gameplay.
- Trailer/screenshots made from real builds.
- Press/community kit and support channel.
- Privacy and support contact.
- Pricing, regional availability and refund policy.
- Update cadence and roadmap communication.
- No implication of official IPL affiliation without authorisation.

## 10. Minimum non-tech checklist before a public beta
- [ ] Clear target audience and differentiated promise.
- [ ] Cricket rules reviewed.
- [ ] Data provenance recorded.
- [ ] Rights register complete for all shipped assets.
- [ ] Fictional/real content labels clear.
- [ ] Art and UX consistency reviewed.
- [ ] User testing completed and issues triaged.
- [ ] Save recovery and support instructions written.
- [ ] Privacy/terms/platform checklist reviewed.
- [ ] Feedback and incident-response process ready.
