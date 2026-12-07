# Leadership and decision authority

## Purpose

Represent the fictional governance model of each career franchise and make decision rights explicit. This is a simulation system, not a factual directory of real IPL owners, directors, coaches or captains.

## Governance models

- **Owner-led:** owner representative has final authority over budget, recruitment and staffing.
- **Board oversight:** board controls budget; Director of Cricket controls recruitment; staffing is shared between board and director.
- **Director-led:** board controls budget; Director of Cricket controls recruitment and staffing.
- **Coach-led:** board controls budget; head coach controls recruitment, development, selection and tactics; Director of Cricket controls staffing.

## Roles and authorization

Every franchise receives generic seats for Owner, Board, Director of Cricket, Head Coach and Captain. Default display names are role placeholders. Users may provide fictional custom seat labels; the game does not infer real staff identities.

authorizeLeadershipDecision(structure, domain, proposedByRole) returns:
- APPROVED when the proposing role is authorized for that domain.
- APPROVAL_REQUIRED with the authorized roles when the proposer lacks direct authority.

The caller must not treat an approval-required result as an approved decision. This slice exposes the domain contract and authority matrix in the career UI. Interactive approval routing is a later implementation.

## Decision domains

Budget, recruitment, staffing, development, team selection and tactics each have explicit authorized roles. The model is versioned and persisted with the career. Old saves without leadership metadata receive a deterministic rival model and a Director-led user default.

## Evidence boundary

These governance models are simulation choices. Do not describe them as actual practices of any named IPL franchise or attribute them to real individuals without reliable, season-specific public evidence.
