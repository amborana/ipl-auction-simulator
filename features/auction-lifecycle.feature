@phase1 @auction
Feature: Deterministic auction lifecycle
  The auction kernel is the sole authority for legal auction state transitions.

  @AC-AUC-001
  Scenario: Nominate a registered player and sell the lot to the highest bidder
    Given an auction with a registered batter priced at 100 lakh
    When franchise alpha nominates the player
    Then the lot opens at 100 lakh
    When franchise alpha bids 100 lakh
    Then the bid is accepted
    When franchise beta bids 125 lakh
    Then the bid is accepted
    When the lot closes
    Then franchise beta owns the player for 125 lakh

  @AC-AUC-002
  Scenario: Close a lot with no bids as unsold
    Given an auction with a registered batter priced at 100 lakh
    When franchise alpha nominates the player
    Then the lot opens at 100 lakh
    When the lot closes
    Then the lot is unsold

  @AC-AUC-003
  Scenario: Reject nomination when nationality is unknown
    Given an auction with a registered player whose nationality is unknown
    When franchise alpha nominates the player
    Then the nomination is rejected with UNKNOWN_NATIONALITY

  @AC-AUC-004
  Scenario: Reject a stale command without mutating the auction
    Given an auction with a registered batter priced at 100 lakh
    When franchise alpha nominates the player
    And franchise beta submits a nomination against version 0
    Then the command is rejected with STALE_VERSION
    And the auction remains at version 1

  @AC-AUC-005
  Scenario: Apply progressive bid increments at the configured threshold
    Given an auction with progressive bid increments
    When franchise alpha nominates the player
    Then the lot opens at 100 lakh
    When franchise alpha bids 100 lakh
    Then the bid is accepted
    When franchise beta bids 125 lakh
    Then the bid is accepted
    When franchise alpha bids 150 lakh
    Then the bid is accepted
    When franchise beta bids 175 lakh
    Then the bid is accepted
    When franchise alpha bids 200 lakh
    Then the bid is accepted
    Then the next legal bid is 250 lakh

  @AC-AUC-006
  Scenario: Withdraw and re-enter an unsold lot under explicit simulation rules
    Given an auction with accelerated lots and withdrawals enabled
    When franchise alpha nominates the player
    When the auctioneer withdraws the lot
    Then the lot is withdrawn
    When franchise alpha nominates the player as an accelerated lot
    Then the lot opens on attempt 2

  @AC-AUC-007
  Scenario: Exercise a matching right at the standing bid
    Given an auction with a matching right for franchise beta
    When franchise alpha nominates the player
    When franchise alpha bids 100 lakh
    Then the bid is accepted
    When the lot closes
    Then the matching-right decision is pending for beta
    When franchise beta exercises the matching right
    Then franchise beta owns the player for 100 lakh

  @AC-AUC-008
  Scenario: Decline a matching right and award the lot to the standing bidder
    Given an auction with a matching right for franchise beta
    When franchise alpha nominates the player
    When franchise alpha bids 100 lakh
    Then the bid is accepted
    When the lot closes
    Then the matching-right decision is pending for beta
    When franchise beta declines the matching right
    Then franchise alpha owns the player for 100 lakh

  @AC-AUC-009
  Scenario: Account for retained players and pre-auction commitments before the auction
    Given an auction with one retained player and pre-auction commitments
    Then franchise alpha has 12700 lakh remaining after retentions
    And franchise alpha has retention spend of 200 lakh

  @AC-AUC-010
  Scenario: Replay the same auction command stream to reproduce the final state
    Given a seeded auction with one registered player
    When franchise alpha nominates the player
    When franchise alpha bids 100 lakh
    Then the bid is accepted
    When the lot closes
    Then replaying the auction reproduces the same state

  @AC-AUC-011
  Scenario: Save and restore an in-progress auction without losing the current lot
    Given a seeded auction with one registered player
    When franchise alpha nominates the player
    When the auction snapshot is saved and restored
    Then the restored auction matches the current state

  @AC-AUC-012
  Scenario: Pass a bidding turn while leaving the lot open for rival bids
    Given an auction with a registered batter priced at 100 lakh
    When franchise alpha nominates the player
    And franchise alpha passes this round
    Then the pass is recorded and the lot remains open
    When franchise beta bids 100 lakh
    Then the bid is accepted
    When the lot closes
    Then franchise beta owns the player for 100 lakh

  @AC-AUC-013
  Scenario: Run nine differentiated rival strategies deterministically across a fixed seed matrix
    Given an auction with nine differentiated rival strategies
    When the agents simulate the auction twice across three fixed seeds
    Then all nine rivals are distinct and each seeded result is deterministic

  @AC-AUC-014
  Scenario: Recover safely when a saved auction snapshot disappears before restore
    Given a saved in-progress auction snapshot
    When the saved snapshot is removed before restore
    Then restore reports a missing snapshot without changing active state

  @AC-AUC-015
  Scenario: Recover cleanly when browser storage is unavailable
    Given IndexedDB is unavailable for auction persistence
    When the auction store attempts to load a snapshot
    Then the storage error is explicit and the environment is restored
