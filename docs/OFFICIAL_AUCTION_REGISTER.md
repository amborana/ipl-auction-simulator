# Official IPL 2027 auction register

**Source document date:** 3 December 2026  
**Official final list:** 282 players  
**Status:** importer implemented; generated register is a CI artifact, not yet a checked-in production dataset.

## Source and ingestion

The importer downloads the official IPL PDF and uses Poppler `pdftotext -layout` to preserve table rows. It validates the expected 282 rows, contiguous official list serials, unique serials, recognised countries/specialisms/classifications and positive integer reserve prices. It fails closed when the source layout or published row count changes.

Source: [Official IPL 2027 final auction list (PDF)](https://www.iplt20.com/cms/files/jot2qw8s50z1/1C2rzkzPKzoAooxX6DUxJ2/98f575a1549feb25c4834476e1cfd4cb/TATA_IPL_2027_Auction_List_3rd_December.pdf)

Run from `prototype/` after installing Poppler:

```bash
npm run data:import:cricsheet
node ../scripts/download-and-import-ipl-2027-auction-register.mjs
```

The generated file is `prototype/src/data/ipl-2027-auction-register.json`. CI uploads it as an inspectable artifact.

## Fields and evidence boundary

Each record carries an official-list serial-derived registration ID, set number/code, player name, country, specialism, capped/uncapped/associate classification, reserve price in lakh, and source provenance. Reserve price is kept separate from simulated valuation and is never treated as a performance label.

The PDF's published list is evidence of inclusion in the 2027 final auction list. It is not evidence of a winning bid, retention, final squad membership or subsequent availability.

## Player identity reconciliation

Cricsheet IDs are not derived from names. Reconciliation follows this order:

1. A curated serial-to-Cricsheet-ID override in `prototype/src/data/ipl-2027-player-identity-aliases.json`.
2. A unique exact normalized-name match across the imported Cricsheet registry.
3. Otherwise, preserve the record as `AMBIGUOUS` or `REVIEW_REQUIRED` with candidate IDs.

No fuzzy match is silently promoted to a canonical identity. Review unresolved records before connecting historical performance to the official auction entry.

## Rights and distribution

The official PDF is linked as provenance. Internal use does not automatically grant rights to redistribute the source document or a derived dataset. Keep the rights review gate in place before public or commercial distribution.
