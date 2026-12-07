@phase2 @rival-intelligence
Feature: Public rival intelligence
  Rival reports use only accepted public auction bids and passes, with uncertainty proportional to evidence.

  @AC-RIVAL-001
  Scenario: Summarize a rival's public bidding behaviour with uncertainty
    Given a seeded auction with a rival public bid and pass
    When public opponent intelligence is generated for the user's franchise
    Then the rival report includes public bid and pass counts
    And the report includes a confidence range and no private strategy fields
