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

  @AC-SAVE-001
  Scenario: Accept a valid current schema-4 career save
    Given a valid current schema 4 career save with its initial purse
    When the current schema career save is classified
    Then it is accepted as current with its original initial purse

  @AC-SAVE-001
  Scenario: Reject malformed save envelope metadata before migration
    Given a schema 3 career save with an invalid update timestamp
    When the malformed metadata career save is classified
    Then it is rejected as invalid without changing the source record

  @AC-SAVE-001
  Scenario: Preserve a legacy fictional demo save without conversion
    Given a legacy schema 1 fictional demo save
    When the legacy demo career save is classified
    Then it is classified as legacy demo without changing the source record

  @AC-SAVE-001
  Scenario: Preserve a future-version record stored in IndexedDB
    Given a future schema career save persisted in IndexedDB
    When the future schema career save is classified and reloaded
    Then it remains unsupported and its stored payload is unchanged
