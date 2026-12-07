@phase2 @venue-context
Feature: Season-specific venue and pitch context
  Venue identity is sourced by season and pitch conditions remain uncertain simulation inputs until evidence exists.

  @AC-VENUE-001
  Scenario: Generate a reproducible venue context without inventing pitch certainty
    Given a registered 2026 season venue with a neutral pitch prior
    When a seeded match-day venue context is generated
    Then the venue identity and source provenance are retained
    And the pitch sample is reproducible and bounded by broad uncertainty
