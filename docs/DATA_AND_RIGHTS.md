# Data, Licensing and Integrity

**Version:** 1.1  
**Status:** Policy required before production datasets  
**Last updated:** 2026-12-04

## Data categories
Verified real player; historical/retired real player; generated fictional player; imported record awaiting verification. Never merge generated players with real identities.

## Provenance
Every factual field records source name/URL, retrieval date, season/period, verification status, confidence/quality note and licence/terms review. Missing data remains missing unless explicitly labelled as estimated. Never invent historical statistics.

## IPL match and player statistics
Cricsheet IPL JSON is the planned primary ball-by-ball source for derived season aggregates. Its JSON/YAML/CSV data is published under ODbL-1.0; preserve attribution and comply with applicable share-alike obligations. The importer records season, player registry ID, source URL, licence and retrieval timestamp. Derived aggregates must be validated against official scorecards before production. Cricsheet match files do not reliably supply player roles, nationality, age, batting/bowling style or auction prices; those fields must remain absent until separately sourced and reviewed. Never infer a biography from a name or a player role from a partial statistical sample.

## Fact vs simulation
Historical stats and sourced biographical facts are read-only source facts. Simulated ratings, form, morale, fitness, potential and career outcomes live in separate career-state models and are labelled in the UI.

## Rights register
Names, league/team marks, logos, photos, likeness, datasets, music, sound effects, voices and commentary are separate rights categories. Record asset ID, source/creator, licence, attribution, permitted use, territory, expiry and review status. Unclear rights means do not ship commercially.

## Generated prospects
Use fictional names and biographies. Avoid profiles that could be mistaken for real people. Prefer original avatars over scraped photos and never clone voices without authorisation.

## Release gate
Before public release, complete rights review for all datasets, images, logos, audio and brand references. Keep a replaceable fictional-content path.
