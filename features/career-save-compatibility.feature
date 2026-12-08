@career-save @persistence
Feature: Career save compatibility and safe migration
  Existing careers must survive browser database upgrades and unsupported save formats must never be rewritten by an older client.

  @AC-SAVE-001
  Scenario: Migrate a supported season career and preserve unknown future saves
    Given a valid schema 3 career save without an initial purse
    When the career save is classified for loading
    Then it is migrated to schema 4 with the saved franchise purse
    When a future schema career save is classified
    Then it is reported as unsupported without changing its contents

  @AC-SAVE-002
  Scenario: Upgrade the browser database without losing existing career data
    Given an IndexedDB version 1 database containing a career
    When the current career store opens the database
    Then the database upgrades to version 2
    And the existing career and both object stores are preserved
