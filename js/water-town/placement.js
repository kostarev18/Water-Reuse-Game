//js/water-town/placement.js

function createTownPlacementTools(state) {
  const {
    getSites,
    getAdjacency,
    getElevation,
    getMoisture,
    getRivers,
    getTerrainFields,
    getCellTypes,
    getWidth,
    getHeight,
    getSeed,
  } = state;

  function getCellSlope(index) {
    const elevation = getElevation();
    const adjacency = getAdjacency();

    if (!elevation || !adjacency?.[index]) {
      return 1;
    }

    let total = 0;
    let count = 0;

    for (const neighbour of adjacency[index]) {
      total += Math.abs(elevation[index] - elevation[neighbour]);
      count++;
    }

    return count ? total / count : 1;
  }

  function riverDistanceToCell(index) {
    const rivers = getRivers() ?? [];

    if (!rivers.length) {
      return 999999;
    }

    const site = getSites()[index];
    let closestDistance = Infinity;

    for (const river of rivers) {
      for (const [x, y] of river.path) {
        closestDistance = Math.min(
          closestDistance,
          Math.hypot(site.cx - x, site.cy - y),
        );
      }
    }

    return closestDistance;
  }

  function chooseWaterTownCell() {
    const sites = getSites();
    const types = getCellTypes();
    const elevation = getElevation();
    const moisture = getMoisture();
    const terrainFields = getTerrainFields();
    const width = getWidth();
    const height = getHeight();

    if (!types || !elevation || !terrainFields) {
      return -1;
    }

    let bestCell = -1;
    let bestScore = -Infinity;

    for (let index = 0; index < sites.length; index++) {
      const site = sites[index];
      const type = types[index];

      const edgeDistance = Math.min(
        site.cx,
        width - site.cx,
        site.cy,
        height - site.cy,
      );

      if (edgeDistance < Math.min(width, height) * 0.16) {
        continue;
      }

      if (type !== "land" && type !== "coastline") {
        continue;
      }

      const elevationValue = elevation[index];
      const moistureValue = moisture?.[index] ?? 0.5;
      const slope = getCellSlope(index);
      const riverDistance = riverDistanceToCell(index);

      const mountain = sampleField(
        terrainFields.mountainField,
        site.cx,
        site.cy,
        width,
        height,
        Math.ceil(width / 3),
        Math.ceil(height / 3),
      );

      const lake = sampleField(
      terrainFields.lakeField,
      site.cx,
      site.cy,
      width,
      height,
      Math.ceil(width / 3),
      Math.ceil(height / 3),
    );

    if (
      elevationValue > 0.72 ||
      slope > 0.12 ||
      mountain > 0.32 ||
      lake > -0.28
    ) {
      continue;
    }

      const mapCenterDistance = Math.hypot(
        site.cx - width * 0.5,
        site.cy - height * 0.5,
      );

      const maxCenterDistance = Math.hypot(width * 0.5, height * 0.5);
      const centerScore = 1 - mapCenterDistance / maxCenterDistance;

      let score = 0;
      score += centerScore * 32;
      score += moistureValue * 20;
      score += (1 - slope) * 25;
      score += (1 - mountain) * 20;

      if (riverDistance < 55) score += 45;
      else if (riverDistance < 110) score += 32;
      else if (riverDistance < 180) score += 18;
      else if (riverDistance < 280) score += 6;

      score += rng(getSeed() + index * 17)() * 4;

      if (score > bestScore) {
        bestScore = score;
        bestCell = index;
      }
    }

    return bestCell;
  }

  function distanceBetween(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function hasFacilityClearance(candidate, facilities, minimumDistance) {
    return facilities.every(
      (existing) =>
        distanceBetween(candidate, existing) >= minimumDistance,
    );
  }

  function findClearTownPosition(center, facilities, options = {}) {
    const {
      minRadius = 35,
      maxRadius = 115,
      minDistance = 42,
      tries = 160,
    } = options;

    const width = getWidth();
    const height = getHeight();
    const terrainFields = getTerrainFields();

    const random = rng(
      getSeed() +
        Math.round(center.x * 13) +
        Math.round(center.y * 31) +
        facilities.length * 997,
    );

    for (let attempt = 0; attempt < tries; attempt++) {
      const angle = random() * Math.PI * 2;
      const radius = minRadius + random() * (maxRadius - minRadius);

      const x = clamp(
        center.x + Math.cos(angle) * radius,
        12,
        width - 12,
      );

      const y = clamp(
        center.y + Math.sin(angle) * radius,
        12,
        height - 12,
      );

      const isLand =
        sampleField(
          terrainFields.landField,
          x,
          y,
          width,
          height,
          Math.ceil(width / 3),
          Math.ceil(height / 3),
        ) > 0.28;

      const mountain = sampleField(
        terrainFields.mountainField,
        x,
        y,
        width,
        height,
        Math.ceil(width / 3),
        Math.ceil(height / 3),
      );
      const lake = sampleField(
        terrainFields.lakeField,
        x,
        y,
        width,
        height,
        Math.ceil(width / 3),
        Math.ceil(height / 3),
      );

      const candidate = { x, y };

      if (
        isLand &&
        lake < -0.28 &&
        mountain < 0.32 &&
        hasFacilityClearance(candidate, facilities, minDistance)
      ) {
        return candidate;
      }
    }

    return null;
  }

  return {
    chooseWaterTownCell,
    findClearTownPosition,
  };
}