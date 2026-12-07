@phase2 @leadership-authority
Feature: Franchise leadership and decision authority
  Each career franchise uses an explicit fictional governance model with role-based decision rights.

  @AC-LEAD-001
  Scenario: Board oversight assigns recruitment authority to the Director of Cricket
    Given a board oversight leadership structure
    When the Director of Cricket proposes a recruitment decision
    Then the recruitment decision is approved
    When the Head Coach proposes a recruitment decision
    Then the proposal requires approval from the Director of Cricket
    And the Head Coach retains tactical authority
