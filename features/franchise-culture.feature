@phase2 @franchise-culture
Feature: Franchise identity and culture
  Culture archetypes are explicitly simulated and influence recruitment and agent strategy without asserting real-world private franchise behaviour.

  @AC-CULT-001
  Scenario: Select a youth development culture and preserve it in the career
    Given a youth development culture profile
    When the culture evaluates a young all-rounder and an experienced all-rounder
    Then the young all-rounder has the higher culture fit
    And the culture profile is applied to the franchise bidding strategy
