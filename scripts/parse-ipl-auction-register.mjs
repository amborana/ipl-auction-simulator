/**
 * Parse the official IPL 2027 auction PDF's pdftotext -layout output.
 * Stable record IDs are derived from the official list serial, never player names.
 */
const COUNTRIES = [
  "United Arab Emirates", "United States of America", "South Africa",
  "New Zealand", "West Indies", "Hong Kong", "United States",
  "Afghanistan", "Australia", "Bangladesh", "Canada", "England",
  "India", "Ireland", "Namibia", "Nepal", "Netherlands", "Oman",
  "Pakistan", "Scotland", "Sri Lanka", "USA", "Zimbabwe",
];
const ROLES = new Map([
  ["BATTER", "BATTER"],
  ["ALL-ROUNDER", "ALL_ROUNDER"],
  ["WICKETKEEPER", "WICKET_KEEPER"],
  ["WICKET-KEEPER", "WICKET_KEEPER"],
  ["BOWLER", "BOWLER"],
]);
const CLASSIFICATIONS = new Map([
  ["CAPPED", "CAPPED"],
  ["UNCAPPED", "UNCAPPED"],
  ["ASSOCIATE", "ASSOCIATE"],
]);

function findCountry(tokens) {
  const candidates = COUNTRIES
    .map((country) => ({ country, words: country.split(" ") }))
    .sort((a, b) => b.words.length - a.words.length);
  for (let index = 0; index < tokens.length; index += 1) {
    for (const candidate of candidates) {
      const actual = tokens.slice(index, index + candidate.words.length).join(" ").toLowerCase();
      if (actual === candidate.country.toLowerCase()) {
        return { country: candidate.country, start: index, end: index + candidate.words.length };
      }
    }
  }
  return null;
}

function parsePlayerLine(line) {
  const match = line.match(/^\s*(\d{1,3})\s+(\d{1,2})\s+([A-Z]+\d{1,2})\s+(.+?)\s*$/);
  if (!match) return null;
  const listSerial = Number(match[1]);
  const setNumber = Number(match[2]);
  const setCode = match[3];
  const tokens = match[4].trim().split(/\s+/);
  const countryMatch = findCountry(tokens);
  if (!countryMatch || countryMatch.start === 0) {
    throw new Error("Could not locate a recognised country in auction-list row " + listSerial + ": " + line);
  }
  const playerName = tokens.slice(0, countryMatch.start).join(" ").trim();
  const tail = tokens.slice(countryMatch.end);
  const roleToken = tail.find((token) => ROLES.has(token.toUpperCase()));
  const classificationIndex = tail.findIndex((token) => CLASSIFICATIONS.has(token.toUpperCase()));
  if (!playerName || !roleToken || classificationIndex < 0) {
    throw new Error("Missing player name, specialism or classification in auction-list row " + listSerial + ": " + line);
  }
  const reservePriceToken = tail[classificationIndex + 1];
  if (!reservePriceToken || !/^\d+$/.test(reservePriceToken)) {
    throw new Error("Missing numeric reserve price in auction-list row " + listSerial + ": " + line);
  }

  // The official PDF publishes historical IPL appearances and (where
  // applicable) the player's 2026 franchise and 2026 appearances immediately
  // before the capped/uncapped classification. Preserve these facts rather
  // than treating a zero-history player as an unresolved Cricsheet identity.
  const franchiseCodes = new Set(["CSK", "DC", "GT", "KKR", "LSG", "MI", "PBKS", "RR", "RCB", "SRH"]);
  const beforeClassification = tail.slice(0, classificationIndex);
  let iplAppearances = null;
  let season2026Team = null;
  let season2026Appearances = null;
  if (beforeClassification.length >= 3 &&
      franchiseCodes.has(beforeClassification[beforeClassification.length - 2])) {
    const currentAppearances = beforeClassification[beforeClassification.length - 1];
    const historicalAppearances = beforeClassification[beforeClassification.length - 3];
    if (!/^\d+$/.test(currentAppearances) || !/^\d+$/.test(historicalAppearances)) {
      throw new Error("Invalid IPL appearance columns in auction-list row " + listSerial + ": " + line);
    }
    season2026Team = beforeClassification[beforeClassification.length - 2];
    season2026Appearances = Number(currentAppearances);
    iplAppearances = Number(historicalAppearances);
  } else {
    const historicalAppearances = beforeClassification[beforeClassification.length - 1];
    if (historicalAppearances && /^\d+$/.test(historicalAppearances)) {
      iplAppearances = Number(historicalAppearances);
    }
  }

  return {
    registrationId: "ipl-2027-auction-" + String(listSerial).padStart(3, "0"),
    listSerial,
    setNumber,
    setCode,
    fullName: playerName,
    country: countryMatch.country,
    specialism: ROLES.get(roleToken.toUpperCase()),
    classification: CLASSIFICATIONS.get(tail[classificationIndex].toUpperCase()),
    iplAppearances,
    season2026Team,
    season2026Appearances,
    reservePriceLakhs: Number(reservePriceToken),
  };
}

export function parseAuctionRegisterText(text, options = {}) {
  const expectedCount = options.expectedCount ?? 282;
  const records = [];
  for (const line of String(text).split(/\r?\n/)) {
    if (!/^\s*\d{1,3}\s+\d{1,2}\s+[A-Z]+\d{1,2}\s+/.test(line)) continue;
    const record = parsePlayerLine(line);
    if (record) records.push(record);
  }
  if (records.length !== expectedCount) {
    throw new Error("Expected " + expectedCount + " official auction rows; parsed " + records.length);
  }
  const serials = records.map((record) => record.listSerial);
  if (new Set(serials).size !== records.length) throw new Error("Duplicate official list serial detected");
  for (let index = 0; index < records.length; index += 1) {
    if (serials[index] !== index + 1) {
      throw new Error("Official list serials must be contiguous from 1; expected " + (index + 1) + " but found " + serials[index]);
    }
  }
  if (records.some((record) => !Number.isSafeInteger(record.reservePriceLakhs) || record.reservePriceLakhs <= 0)) {
    throw new Error("Official reserve prices must be positive integer lakh amounts");
  }
  return records;
}

export function normalizePlayerName(value) {
  return String(value).normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

export function reconcilePlayerIdentities(records, playerSeasonRecords, aliases = {}) {
  const idsByName = new Map();
  for (const player of playerSeasonRecords) {
    const key = normalizePlayerName(player.name);
    if (!key) continue;
    const ids = idsByName.get(key) ?? new Set();
    ids.add(player.playerId);
    idsByName.set(key, ids);
  }
  return records.map((record) => {
    if (record.iplAppearances === 0) {
      return {
        ...record,
        identity: {
          status: "NO_HISTORICAL_IPL_APPEARANCE",
          playerId: null,
          candidateIds: [],
        },
      };
    }
    const aliasId = aliases[String(record.listSerial)];
    if (aliasId) {
      const exists = playerSeasonRecords.some((player) => player.playerId === aliasId);
      if (!exists) throw new Error("Identity alias for list serial " + record.listSerial + " references unknown Cricsheet player ID " + aliasId);
      return { ...record, identity: { status: "MATCHED_ALIAS", playerId: aliasId, candidateIds: [aliasId] } };
    }
    const candidates = [...(idsByName.get(normalizePlayerName(record.fullName)) ?? [])].sort();
    if (candidates.length === 1) {
      return { ...record, identity: { status: "MATCHED_EXACT", playerId: candidates[0], candidateIds: candidates } };
    }
    return {
      ...record,
      identity: {
        status: candidates.length > 1 ? "AMBIGUOUS" : "REVIEW_REQUIRED",
        playerId: null,
        candidateIds: candidates,
      },
    };
  });
}
