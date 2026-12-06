# Data, Licensing and Integrity

**Version:** 1.1  
**Status:** Policy required before production datasets  
**Last updated:** 2026-12-04

## Data categories
Verified real player; historical/retired real player; generated fictional player; imported record awaiting verification. Never merge generated players with real identities.

## Provenance
Every factual field records source name/URL, retrieval date, season/period, verification status, confidence/quality note and licence/terms review. Missing data remains missing unless explicitly labelled as estimated. Never invent historical statistics.

## IPL match and player statistics
Cricsheet IPL JSON is the primary source for derived season aggregates. Its JSON/YAML/CSV data is published under ODbL-1.0; preserve attribution and comply with applicable share-alike obligations. The importer records season, player registry ID, source URL, licence and retrieval timestamp. Derived aggregates must be validated against official scorecards before production. Cricsheet match files do not reliably supply player roles, nationality, age, batting/bowling style or auction prices; those fields must remain absent until separately sourced and reviewed. Never infer a biography from a name or a player role from a partial statistical sample.

The bundled 2026 participant roster and sourced role metadata are from [openIPL](https://github.com/sachin-dul/openIPL), whose data is licensed CC BY 4.0 and derived from Cricsheet. Attribute openIPL and Cricsheet. Historical roles inferred from a season's statistical sample are marked as estimates; the 2026 roster roles are marked as sourced metadata. Simulated market valuation and negotiation attributes must never be represented as actual auction prices or real player traits.
