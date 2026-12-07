@phase2 @player-development
Feature: Player development and coaching
  Signed players receive simulated skill and potential profiles; training is bounded and coach-assisted.

  @AC-DEV-001
  Scenario: Improve a signed batter with a role-matched batting coach
    Given a signed batter with a simulated development profile and a batting coach
    When the player completes a balanced batting training session
    Then batting skill improves and fatigue is recorded
    And the training session is stored in development history
