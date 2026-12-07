@phase2 @team-dynamics
Feature: Team morale and relationships
  Morale, chemistry, trust and tension are simulated, bounded and explainable management state.

  @AC-DYN-001
  Scenario: Improve team morale through a meeting and reduce relationship tension through mediation
    Given a franchise with two registered team members
    When the franchise holds its seasonal team meeting
    Then average morale and relationship trust increase
    When leadership mediates the relationship
    Then relationship tension decreases and the mediation is recorded
