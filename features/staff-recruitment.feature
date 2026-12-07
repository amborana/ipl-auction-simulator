@phase2 @staff-recruitment
Feature: Staff recruitment and contracts
  A franchise can recruit fictional specialist staff within its staffing authority and separate staff budget.

  @AC-STAFF-001
  Scenario: Hire a batting coach under board oversight and require authority for unauthorized hiring
    Given a board oversight staff market
    When the Director of Cricket hires a batting coach on a two-season contract
    Then the staff contract is active and the budget is committed
    When the Head Coach attempts to hire an analyst
    Then staffing approval is required from the Board or Director of Cricket
