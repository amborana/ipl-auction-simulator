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
