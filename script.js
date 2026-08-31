const waterTownAssets = createWaterTownAssets(() => {
  redrawFrame(flowTick);
});

const {
  houseIcons,
  gardenIcons,
  waterPlantIcon,
  waterReuseTankIcon,
  fountainIcon,
  toiletIcon,
  poolIcon,
  laundryIcon,
} = waterTownAssets;

const cv = document.getElementById("canvas"),
  ctx = cv.getContext("2d"),
  x = (id) => document.getElementById(id);

let W = 1280,
  H = 720;
let sites,
  ids,
  adj,
  edges,
  edgeCells,
  showSites = true,
  lastTypes,
  lastRivers = [],
  cellElevation = null,
  cellMoisture = null,
  terrain = false,
  baseMap = null,
  flowTick = 0;
let delaunay = null;
let voronoi = null;
const mapMeshTools = createMapMeshTools({
  getSites: () => sites,
  getDelaunay: () => delaunay,
  getVoronoi: () => voronoi,
  getWidth: () => W,
  getHeight: () => H,
  setDelaunay: (value) => {
    delaunay = value;
  },
  setVoronoi: (value) => {
    voronoi = value;
  },
});
let noisyEdges = new Map();
const noisyEdgeTools = createNoisyEdgeTools({
  getSites: () => sites,
  getEdges: () => edges,
  getMapCorners: () => window.mapCorners,
  setNoisyEdges: (nextNoisyEdges) => {
    noisyEdges = nextNoisyEdges;
  },
});
let noisyWaterMask = null;
let terrainFields = null;
let waterTown = null;
let townZoomed = false;
let camera = {
  scale: 1,
  x: 0,
  y: 0,
};
let cameraTarget = {
  scale: 1,
  x: 0,
  y: 0,
};
const mapCameraHelpers = createMapCameraHelpers({
  getCanvas: () => cv,
  getCamera: () => camera,
  getCameraTarget: () => cameraTarget,
  getWidth: () => W,
  getHeight: () => H,
});
let isDraggingMap = false;

let dragStart = {
  x: 0,
  y: 0,
  cameraX: 0,
  cameraY: 0,
};
let hoveredFacility = null;
let selectedFacility = null;
let activePipeTool = "blackwater";
let pipeStartFacility = null;
let playerPipes = [];

let systemReport = null;
let runPulseUntil = 0;

const waterSystemValidator = createWaterSystemValidator();
const playerPipeTools = createPlayerPipeTools();
const townPlacementTools = createTownPlacementTools({
  getSites: () => sites,
  getAdjacency: () => adj,
  getElevation: () => cellElevation,
  getMoisture: () => cellMoisture,
  getRivers: () => lastRivers,
  getTerrainFields: () => terrainFields,
  getCellTypes: () => lastTypes,
  getWidth: () => W,
  getHeight: () => H,
  getSeed: () => Number(x("seed").value),
});

const townRoadPlanner = createTownRoadPlanner();

const townRoadRenderer = createTownRoadRenderer(() => Number(x("seed").value));

const waterTownLifecycle = createWaterTownLifecycle({
  getTerrainFields: () => terrainFields,
  getCellElevation: () => cellElevation,
  getLastTypes: () => lastTypes,
  getTownPlacementTools: () => townPlacementTools,
  getTownRoadPlanner: () => townRoadPlanner,
  getSites: () => sites,
  getSeed: () => x("seed").value,
  getTownSize: () => x("townSize").value,
  getHouseIcons: () => houseIcons,
  getGardenIcons: () => gardenIcons,
  getWidth: () => W,
  getHeight: () => H,

  setWaterTown: (value) => {
    waterTown = value;
  },
  setTownZoomed: (value) => {
    townZoomed = value;
  },
  resetCamera: () => {
    camera.scale = 1;
    camera.x = 0;
    camera.y = 0;
    cameraTarget.scale = 1;
    cameraTarget.x = 0;
    cameraTarget.y = 0;
  },
  setPipeStartFacility: (value) => {
    pipeStartFacility = value;
  },
  setPlayerPipes: (value) => {
    playerPipes = value;
  },
  setSystemReport: (value) => {
    systemReport = value;
  },
  setRunPulseUntil: (value) => {
    runPulseUntil = value;
  },
  redrawFrame: () => redrawFrame(flowTick),
  setStats: (message) => {
    x("stats").textContent = message;
  },
});

const townOverviewRenderer = createTownOverviewRenderer((context, roads) => {
  townRoadRenderer.drawTownOverviewRoads(context, roads);
});

const facilityGeometryTools = createFacilityGeometryTools();

const playerPipeRenderer = createPlayerPipeRenderer(
  () => systemReport,
);

const systemFeedbackRenderer = createSystemFeedbackRenderer({
  getCanvas: () => cv,
  getWaterTown: () => waterTown,
  getRules: () => RULES,
  getFacilityHitRadius: (facility) =>
    facilityGeometryTools.getFacilityHitRadius(facility),
});

const RULES = {
  house: "house",
  treatmentPlant: "plant",
  reuseTank: "tank",
  garden: "garden",
  river: "river",
  toilet: "toilet",
  pool: "pool",
  laundry: "laundry",
  environment: "environment",
};

const waterSystemRunner = createWaterSystemRunner({
  getWaterTown: () => waterTown,
  getTownZoomed: () => townZoomed,
  getPlayerPipes: () => playerPipes,
  waterSystemValidator,
  rules: RULES,
  setPipeStartFacility: (value) => {
    pipeStartFacility = value;
  },
  setSystemReport: (value) => {
    systemReport = value;
  },
  setRunPulseUntil: (value) => {
    runPulseUntil = value;
  },
  redrawFrame: () => redrawFrame(flowTick),
  setStats: (message) => {
    x("stats").textContent = message;
  },
});

const C = {
  neutral: "#d9cfba",
  sea: "#317fc4",
  lake: "#bfe5f4",
  land: "#83a85f",
  coastline: "#d7c57b",
};

const waterTownRenderer = createWaterTownRenderer({
  getWaterTown: () => waterTown,
  getTownZoomed: () => townZoomed,
  getTownLabelsEnabled: () => x("townLabels").value === "yes",
  getPipeStartFacility: () => pipeStartFacility,
  getHoveredFacility: () => hoveredFacility,
  getSelectedFacility: () => selectedFacility,
  getPlayerPipes: () => playerPipes,
  getSystemReport: () => systemReport,
  townOverviewRenderer,
  townRoadRenderer,
  playerPipeRenderer,
  systemFeedbackRenderer,
  facilityGeometryTools,
  houseIcons,
  gardenIcons,
  waterPlantIcon,
  waterReuseTankIcon,
  fountainIcon,
  toiletIcon,
  poolIcon,
  laundryIcon,
  drawImageContain,
});

function generate() {
  let r = rng(+x("seed").value),
    n = +x("count").value,
    weight = +x("weight").value / 6;

  sites = Array.from({ length: n }, () => {
    const baseX = 10 + r() * (W - 20);
    const baseY = 10 + r() * (H - 20);

    // At 0: regular random distribution.
    // At 1: some sites shift toward random cluster centres,
    // producing more varied Voronoi cell sizes.
    const clusterX = 10 + r() * (W - 20);
    const clusterY = 10 + r() * (H - 20);

    const pull = weight * weight * (0.15 + r() * 0.45);

    return {
      x: lerp(baseX, clusterX, pull),
      y: lerp(baseY, clusterY, pull),
    };
  });
  mapMeshTools.buildMesh();
  for (let pass = 0; pass < +x("relax").value; pass++) {
    ids = mapMeshTools.raster();
    let sx = new Float64Array(n),
      sy = new Float64Array(n),
      ar = new Uint32Array(n);
    for (let y = 0; y < H; y++)
      for (let xx = 0; xx < W; xx++) {
        let i = ids[y * W + xx];
        sx[i] += xx;
        sy[i] += y;
        ar[i]++;
      }
    for (let i = 0; i < n; i++)
      if (ar[i]) {
        sites[i].x = sx[i] / ar[i];
        sites[i].y = sy[i] / ar[i];
      }
    mapMeshTools.buildMesh();
  }
  ids = mapMeshTools.raster();
  let sx = new Float64Array(n),
    sy = new Float64Array(n),
    ar = new Uint32Array(n);
  edgeCells = new Set();
  for (let y = 0; y < H; y++)
    for (let xx = 0; xx < W; xx++) {
      let i = ids[y * W + xx];
      sx[i] += xx;
      sy[i] += y;
      ar[i]++;
      if (!xx || !y || xx === W - 1 || y === H - 1) edgeCells.add(i);
    }
  for (let i = 0; i < n; i++) {
    sites[i].cx = sx[i] / ar[i];
    sites[i].cy = sy[i] / ar[i];
  }
  adj = Array.from({ length: n }, (_, i) => new Set(delaunay.neighbors(i)));

  const visualGeometry = mapMeshTools.buildVoronoiEdges();
  window.mapCorners = visualGeometry.corners;
  edges = visualGeometry.edges;
  noisyEdgeTools.rebuildNoisyEdges();

  lastTypes = Array(n).fill("neutral");
  lastRivers = [];
  cellElevation = cellMoisture = null;
  noisyWaterMask = null;
  terrain = false;
  baseMap = null;

  draw();
  x("stats").textContent =
    n + " cached cells. Apply terrain to create a connected ocean.";
}

function gauss(px, py, c, s) {
  let dx = px - c[0],
    dy = py - c[1];
  return Math.exp(-(dx * dx + dy * dy) / (2 * s * s));
}
function landGrow(e, target, mass, mode) {
  let n = e.length,
    rank = [...Array(n).keys()].sort((a, b) => e[b] - e[a]),
    land = new Uint8Array(n),
    roots = [],
    rootCount = mode === "continent" ? Math.min(Math.max(1, mass), 2) : mass;
  for (let i = 0; i < rootCount; i++) {
    let p =
      mode === "continent"
        ? 0.12 + ((i + 0.5) / rootCount) * 0.33
        : 0.08 + ((i + 0.5) / rootCount) * 0.78;
    roots.push(rank[Math.min(n - 1, Math.floor(p * n))]);
  }
  let count = 0;
  for (let r of roots)
    if (!land[r]) {
      land[r] = 1;
      count++;
    }
  while (count < target) {
    let best = -1,
      score = -Infinity;
    for (let i = 0; i < n; i++)
      if (!land[i] && [...adj[i]].some((j) => land[j])) {
        let v = e[i];
        if (mode === "continent")
          v -=
            0.22 *
            Math.min(
              sites[i].cx / W,
              1 - sites[i].cx / W,
              sites[i].cy / H,
              1 - sites[i].cy / H,
            );
        if (v > score) {
          score = v;
          best = i;
        }
      }
    if (best < 0) break;
    land[best] = 1;
    count++;
  }
  return land;
}
function classify(types) {
  let sea = new Uint8Array(types.length),
    q = [];
  for (let i of edgeCells)
    if (types[i] === "water") {
      sea[i] = 1;
      q.push(i);
    }
  while (q.length) {
    let a = q.shift();
    for (let b of adj[a])
      if (types[b] === "water" && !sea[b]) {
        sea[b] = 1;
        q.push(b);
      }
  }
  for (let i = 0; i < types.length; i++)
    if (types[i] === "water") types[i] = sea[i] ? "sea" : "lake";
  return types;
}
function graphDistance(types, sources) {
  let d = new Float32Array(types.length);
  d.fill(1e5);
  let q = [],
    h = 0;
  for (let s of sources) {
    d[s] = 0;
    q.push(s);
  }
  while (h < q.length) {
    let a = q[h++],
      nd = d[a] + 1;
    for (let b of adj[a])
      if ((types[b] === "land" || types[b] === "coastline") && nd < d[b]) {
        d[b] = nd;
        q.push(b);
      }
  }
  return d;
}
function buildAtlas(types, r) {
  let n = types.length,
    coast = [];
  for (let i = 0; i < n; i++)
    if (
      (types[i] === "land" || types[i] === "coastline") &&
      [...adj[i]].some((j) => types[j] === "sea" || types[j] === "lake")
    )
      coast.push(i);
  let coastD = graphDistance(types, coast),
    maxD = 1;
  for (let v of coastD) if (v < 1e5) maxD = Math.max(maxD, v);
  let inland = [...Array(n).keys()].filter(
      (i) => types[i] === "land" && coastD[i] > maxD * 0.25,
    ),
    chains = [],
    chainCount = Math.max(
      1,
      Math.min(3, Math.round(+x("masses").value * 0.55)),
    );
  for (let c = 0; c < chainCount; c++) {
    let pool = inland
      .slice()
      .sort(
        (a, b) =>
          coastD[b] + r() * maxD * 0.45 - (coastD[a] + r() * maxD * 0.45),
      );
    let start = pool.find((i) =>
      chains.every(
        (p) =>
          Math.hypot(sites[i].cx - sites[p].cx, sites[i].cy - sites[p].cy) >
          W * 0.18,
      ),
    );
    if (start === undefined) continue;
    let chain = [start],
      cur = start;
    for (let k = 0; k < 2 + ((r() * 3) | 0); k++) {
      let candidates = [...adj[cur]].filter(
        (j) =>
          types[j] === "land" && coastD[j] > maxD * 0.18 && !chain.includes(j),
      );
      if (!candidates.length) break;
      candidates.sort((a, b) => {
        let da = Math.hypot(
            sites[a].cx - sites[start].cx,
            sites[a].cy - sites[start].cy,
          ),
          db = Math.hypot(
            sites[b].cx - sites[start].cx,
            sites[b].cy - sites[start].cy,
          );
        return db - da + (r() - 0.5) * 14;
      });
      cur = candidates[0];
      chain.push(cur);
    }
    chains.push(...chain);
  }
  let ridge = new Float32Array(n);
  for (let p of chains) {
    let d = graphDistance(types, [p]);
    for (let i = 0; i < n; i++)
      if (d[i] < 1e5)
        ridge[i] = Math.max(
          ridge[i],
          Math.exp(-d[i] * 0.34) * (0.7 + r() * 0.22),
        );
  }
  let elev = new Float32Array(n),
    moist = new Float32Array(n),
    maxE = 0;
  for (let i = 0; i < n; i++) {
    if (types[i] !== "land" && types[i] !== "coastline") continue;
    let low = Math.pow(clamp(coastD[i] / maxD), 0.75) * 0.3;
    elev[i] = low + ridge[i] * 0.82;
    maxE = Math.max(maxE, elev[i]);
  }
  for (let i = 0; i < n; i++) {
    if (types[i] !== "land" && types[i] !== "coastline") continue;
    elev[i] = Math.pow(clamp(elev[i] / maxE), 1.42);
    let west = clamp(1 - sites[i].cx / W),
      rainShadow = 0;
    for (let p of chains) {
      if (
        sites[p].cx < sites[i].cx &&
        Math.abs(sites[p].cy - sites[i].cy) < H * 0.22
      )
        rainShadow = Math.max(rainShadow, ridge[p]);
    }
    moist[i] = clamp(
      0.28 + west * 0.27 + (1 - elev[i]) * 0.18 - rainShadow * 0.2 + r() * 0.12,
    );
  }
  return { elev, moist };
}
function riverPath(start, types, flow) {
  let cur = start,
    seen = new Set([cur]),
    path = [[sites[cur].cx, sites[cur].cy]],
    widths = [1.05],
    mouth = null;
  for (let step = 0; step < 80; step++) {
    let next = -1,
      best = Infinity;
    for (let j of adj[cur]) {
      if (seen.has(j)) continue;
      let h = types[j] === "sea" || types[j] === "lake" ? -1 : cellElevation[j];
      if (h < best) {
        best = h;
        next = j;
      }
    }
    if (next < 0) break;
    let here = cellElevation[cur];
    if (best >= 0 && best - here > 0.025) break;
    let cross = edges.get(key(cur, next));
    if (!cross) break;
    path.push([cross.x, cross.y]);
    flow[next] = (flow[next] || 0) + (flow[cur] || 1);
    let size = 1 + Math.min(3.5, Math.sqrt(flow[next] || 1) * 0.46);
    widths.push(size);
    if (types[next] === "sea" || types[next] === "lake") {
      path.push([sites[next].cx, sites[next].cy]);
      widths.push(size);
      mouth = { at: path.length - 1, type: types[next], size };
      break;
    }
    path.push([sites[next].cx, sites[next].cy]);
    widths.push(size);
    seen.add(next);
    if (flow[next] > 1 && next !== start) break;
    cur = next;
  }
  return path.length > 4 ? { path, widths, mouth } : null;
}
const FW = Math.ceil(W / 3); // /4
const FH = Math.ceil(H / 3); // /4
function blurField(source, passes = 5) {
  let a = source;
  let b = new Float32Array(FW * FH);

  for (let pass = 0; pass < passes; pass++) {
    for (let y = 0; y < FH; y++) {
      for (let xx = 0; xx < FW; xx++) {
        let sum = 0;
        let count = 0;

        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = xx + dx;
            const ny = y + dy;

            if (nx < 0 || nx >= FW || ny < 0 || ny >= FH) continue;

            sum += a[ny * FW + nx];
            count++;
          }
        }

        b[y * FW + xx] = sum / count;
      }
    }

    const temp = a;
    a = b;
    b = temp;
  }

  return a;
}

function addCoastNoise(field) {
  const n = perlin(+x("seed").value + 7117);
  const out = new Float32Array(field.length);

  for (let y = 0; y < FH; y++) {
    for (let xx = 0; xx < FW; xx++) {
      const i = y * FW + xx;
      const coast = 1 - Math.min(1, Math.abs(field[i]) / 0.42);

      const detail =
        fb(n, xx / 22, y / 22) * 0.14 + fb(n, xx / 9 + 41, y / 9 - 17) * 0.045;

      out[i] = field[i] + detail * coast;
    }
  }

  return out;
}

function buildLandField() {
  const raw = new Float32Array(FW * FH);

  for (let fy = 0; fy < FH; fy++) {
    for (let fx = 0; fx < FW; fx++) {
      const x0 = Math.min(W - 1, Math.floor(((fx + 0.5) * W) / FW));
      const y0 = Math.min(H - 1, Math.floor(((fy + 0.5) * H) / FH));
      const cell = ids[y0 * W + x0];
      const type = lastTypes[cell];

      raw[fy * FW + fx] = type === "land" || type === "coastline" ? 1 : -1;
    }
  }

  const smoothed = blurField(raw, 7);

  return addCoastNoise(smoothed);
}

function buildLakeField() {
  const raw = new Float32Array(FW * FH);

  for (let fy = 0; fy < FH; fy++) {
    for (let fx = 0; fx < FW; fx++) {
      const x0 = Math.min(W - 1, Math.floor(((fx + 0.5) * W) / FW));
      const y0 = Math.min(H - 1, Math.floor(((fy + 0.5) * H) / FH));
      const cell = ids[y0 * W + x0];

      raw[fy * FW + fx] = lastTypes[cell] === "lake" ? 1 : -1;
    }
  }

  return blurField(raw, 3);
}

function buildBiomeField() {
  const n = perlin(+x("seed").value + 3001);
  const out = new Float32Array(FW * FH);

  for (let fy = 0; fy < FH; fy++) {
    for (let fx = 0; fx < FW; fx++) {
      const value =
        fb(n, fx / 26, fy / 26) * 0.5 +
        fb(n, fx / 11 + 37, fy / 11 - 19) * 0.18;

      out[fy * FW + fx] = value;
    }
  }

  return blurField(out, 2);
}

function buildMountainField() {
  const rng = mulberry32(+x("seed").value + 6203);
  const warpN = perlin(+x("seed").value + 9137);
  const out = new Float32Array(FW * FH);

  const warpAngle = 0.67;
  const ca = Math.cos(warpAngle);
  const sa = Math.sin(warpAngle);

  const ranges = [];
  const rangeCount = 1 + Math.floor(rng() * 2);

  for (let r = 0; r < rangeCount; r++) {
    const angle = rng() * Math.PI * 2;
    const length = FW * (0.22 + rng() * 0.18);
    const cx = FW * (0.25 + rng() * 0.5);
    const cy = FH * (0.25 + rng() * 0.5);
    const points = [];
    const steps = 8 + Math.floor(rng() * 4);

    for (let k = 0; k < steps; k++) {
      const t = k / (steps - 1);
      const along = (t - 0.5) * length;

      const bend =
        Math.sin(t * Math.PI * 1.35 + r * 2.13) * FW * (0.035 + rng() * 0.018);

      points.push([
        cx + Math.cos(angle) * along - Math.sin(angle) * bend,
        cy + Math.sin(angle) * along + Math.cos(angle) * bend,
      ]);
    }

    ranges.push({
      points,
      width: FW * (0.02 + rng() * 0.014),
      strength: 0.78 + rng() * 0.18,
    });
  }

  for (let fy = 0; fy < FH; fy++) {
    for (let fx = 0; fx < FW; fx++) {
      const rx = fx * ca - fy * sa;
      const ry = fx * sa + fy * ca;

      const wx = fb(warpN, rx / 29 + 17, ry / 29 - 31) * 4;

      const wy = fb(warpN, rx / 29 - 53, ry / 29 + 29) * 4;

      const px = fx + wx;
      const py = fy + wy;

      let height = 0;

      for (const range of ranges) {
        let nearest = Infinity;

        for (let k = 1; k < range.points.length; k++) {
          const a = range.points[k - 1];
          const b = range.points[k];

          const dx = b[0] - a[0];
          const dy = b[1] - a[1];
          const len2 = dx * dx + dy * dy || 1;

          const t = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / len2, 0, 1);

          const qx = a[0] + dx * t;
          const qy = a[1] + dy * t;

          nearest = Math.min(nearest, Math.hypot(px - qx, py - qy));
        }

        const ridge = Math.exp(
          -(nearest * nearest) / (2 * range.width * range.width),
        );

        height = Math.max(height, ridge * range.strength);
      }

      out[fy * FW + fx] = height;
    }
  }

  return out;
}
function buildElevationField(landField) {
  const landMask = new Uint8Array(FW * FH);

  for (let fy = 0; fy < FH; fy++) {
    for (let fx = 0; fx < FW; fx++) {
      const i = fy * FW + fx;

      landMask[i] =
        sampleField(
          landField,
          ((fx + 0.5) * W) / FW,
          ((fy + 0.5) * H) / FH,
          W,
          H,
          FW,
          FH,
        ) > 0;
    }
  }

  const waterMask = new Uint8Array(FW * FH);

  for (let i = 0; i < waterMask.length; i++) {
    waterMask[i] = landMask[i] ? 0 : 1;
  }

  const coastDistance = distanceFieldSized(waterMask, FW, FH);

  let maxDistance = 1;

  for (let i = 0; i < coastDistance.length; i++) {
    if (landMask[i]) {
      maxDistance = Math.max(maxDistance, coastDistance[i]);
    }
  }

  const out = new Float32Array(FW * FH);

  for (let i = 0; i < out.length; i++) {
    if (!landMask[i]) {
      out[i] = 0;
      continue;
    }

    const inland = coastDistance[i] / maxDistance;

    // Coast is low; only deep interior becomes high.
    out[i] = Math.pow(inland, 1.6);
  }

  return out;
}

function buildMoistureField(landField, lakeField) {
  const lakeMask = new Uint8Array(FW * FH);
  const landMask = new Uint8Array(FW * FH);

  for (let fy = 0; fy < FH; fy++) {
    for (let fx = 0; fx < FW; fx++) {
      const i = fy * FW + fx;
      const px = ((fx + 0.5) * W) / FW;
      const py = ((fy + 0.5) * H) / FH;

      landMask[i] = sampleField(landField, px, py, W, H, FW, FH) > 0;

      lakeMask[i] = sampleField(lakeField, px, py, W, H, FW, FH) > 0;
    }
  }

  const lakeDistance = distanceFieldSized(lakeMask, FW, FH);

  const out = new Float32Array(FW * FH);
  const n = perlin(+x("seed").value + 4409);

  for (let fy = 0; fy < FH; fy++) {
    for (let fx = 0; fx < FW; fx++) {
      const i = fy * FW + fx;

      if (!landMask[i]) {
        out[i] = 0;
        continue;
      }

      const wetFromLake = Math.exp(-lakeDistance[i] / 18);

      const regional = fb(n, fx / 24 + 11, fy / 24 - 27) * 0.5 + 0.5;

      out[i] = clamp(0.16 + wetFromLake * 0.58 + regional * 0.26, 0, 1);
    }
  }

  return blurField(out, 3);
}
function apply() {
  if (!ids) return;
  let n = sites.length,
    mode = x("mode").value,
    m = +x("masses").value,
    target = Math.round(n * (+x("land").value / 100)),
    r = rng(+x("seed").value + 997),
    cores = [],
    coreCount = mode === "continent" ? Math.min(m, 2) : m;
  for (let i = 0; i < coreCount; i++) {
    let spread = mode === "continent" ? 0.24 : 0.76,
      cx = W * (0.5 + (r() - 0.5) * spread),
      cy = H * (0.5 + (r() - 0.5) * spread),
      radius = mode === "continent" ? 120 + r() * 90 : 36 + r() * 48;
    cores.push([cx, cy, radius]);
  }
  let e = sites.map((s) => {
      let h = 0;
      for (let c of cores) h += gauss(s.cx, s.cy, c, c[2]);
      let edge = Math.min(s.cx / W, 1 - s.cx / W, s.cy / H, 1 - s.cy / H);
      if (mode === "continent") h += edge * 1.05;
      else if (mode === "archipelago") h -= edge * 0.22;
      return (
        h +
        0.12 * Math.sin(s.cx * 0.043 + r() * 4) +
        0.07 * Math.cos(s.cy * 0.057 + r() * 4)
      );
    }),
    types;
  if (mode === "inland") {
    types = Array(n).fill("land");
    let low = [...Array(n).keys()].sort((a, b) => e[a] - e[b]);
    for (let i = 0; i < n - target; i++) types[low[i]] = "lake";
  } else {
    let l = landGrow(
      e,
      target,
      mode === "continent" ? Math.min(m, 2) : m,
      mode,
    );
    types = classify(Array.from(l, (v) => (v ? "land" : "water")));
  }
  for (let z = 0; z < Math.round(+x("lakes").value * m * 2); z++) {
    let cand = sites
      .map((_, i) => i)
      .filter(
        (i) =>
          types[i] === "land" && [...adj[i]].every((j) => types[j] !== "sea"),
      );
    if (!cand.length) break;
    let q = [cand[Math.floor(r() * cand.length)]],
      made = new Set(),
      goal = 1 + Math.floor(r() * 4);
    while (q.length && made.size < goal) {
      let a = q.shift();
      if (made.has(a) || types[a] !== "land") continue;
      made.add(a);
      for (let b of adj[a]) if (r() < 0.67) q.push(b);
    }
    made.forEach((i) => (types[i] = "lake"));
  }
  if (mode !== "inland")
    for (let i = 0; i < n; i++)
      if (types[i] === "land" && [...adj[i]].some((j) => types[j] === "sea"))
        types[i] = "coastline";
  let atlas = buildAtlas(types, r);
  cellElevation = atlas.elev;
  cellMoisture = atlas.moist;
  let flow = new Float32Array(n),
    rivers = [],
    candidates = [...Array(n).keys()]
      .filter((i) => types[i] === "land" && cellElevation[i] > 0.42)
      .sort((a, b) => cellElevation[b] - cellElevation[a] || r() - 0.5);
  for (let start of candidates) {
    if (rivers.length >= +x("rivers").value) break;
    if (flow[start] > 2) continue;
    flow[start] += 1;
    let river = riverPath(start, types, flow);
    if (river) rivers.push(river);
  }
  lastTypes = types;
  lastRivers = rivers;
  const landField = buildLandField();
  const lakeField = buildLakeField();

  terrainFields = {
    landField,
    lakeField,
    elevationField: buildElevationField(landField),
    moistureField: buildMoistureField(landField, lakeField),
    biomeField: buildBiomeField(),
    mountainField: buildMountainField(),
  };

  noisyWaterMask = null;

  terrain = false;
  baseMap = null;
  draw();
  let c = {};
  types.forEach((v) => (c[v] = (c[v] || 0) + 1));
  x("stats").textContent =
    `${n} cells · ${c.land || 0} land · ${c.coastline || 0} coast · ${c.sea || 0} connected ocean · ${c.lake || 0} lakes · ${rivers.length} atlas rivers`;
}

function biome(h, m, v, nearWater, blend) {
  let dry = [181, 164, 91],
    grass = [124, 165, 82],
    forest = [53, 121, 70],
    rain = [29, 95, 61],
    foothill = [105, 123, 81],
    rock = [117, 111, 99],
    snow = [232, 238, 232],
    wet = [78, 138, 89],
    fertile = clamp(m + nearWater * 0.3 + v * 0.05),
    low = mix(dry, grass, smooth(0.16, 0.72, fertile)),
    wood = mix(low, forest, smooth(0.37, 0.78, fertile)),
    lush = mix(wood, rain, smooth(0.72, 0.96, fertile)),
    hill = mix(lush, foothill, smooth(0.43, 0.67, h)),
    upland = mix(hill, rock, smooth(0.62, 0.82, h + v * 0.025)),
    high = mix(upland, snow, smooth(0.79, 0.95, h + v * 0.035)),
    shore = mix(wet, low, smooth(0.16, 0.66, nearWater));
  return mix(high, shore, nearWater * blend * 0.32);
}
function render() {
  if (!ids) {
    generate();
    apply();
  }
  terrain = true;
  baseMap = null;
  draw();
  x("stats").textContent =
    "Rendered fantasy atlas with ridge chains, climate basins, blended biomes, and layered water.";
}

function drawCellBoundaries(g) {
  const showAll = x("merge").value === "no";
  g.save();
  g.strokeStyle = "rgba(67,69,60,.34)";
  g.lineWidth = 0.65;
  g.beginPath();
  for (let y = 0; y < H; y++)
    for (let xx = 1; xx < W; xx++) {
      let a = ids[y * W + xx - 1],
        b = ids[y * W + xx];
      if (a !== b && (showAll || lastTypes[a] !== lastTypes[b])) {
        g.moveTo(xx, y);
        g.lineTo(xx, y + 1);
      }
    }
  for (let y = 1; y < H; y++)
    for (let xx = 0; xx < W; xx++) {
      let a = ids[(y - 1) * W + xx],
        b = ids[y * W + xx];
      if (a !== b && (showAll || lastTypes[a] !== lastTypes[b])) {
        g.moveTo(xx, y);
        g.lineTo(xx + 1, y);
      }
    }
  g.stroke();
  g.restore();
}

function riverSegmentOnLand(a, b) {
  if (!terrainFields?.landField) return true;

  const mx = (a[0] + b[0]) * 0.5;
  const my = (a[1] + b[1]) * 0.5;

  return sampleField(terrainFields.landField, mx, my, W, H, FW, FH) > 0;
}

function keepRiverPointOnLand(point) {
  if (!terrainFields?.landField) return point;

  let x0 = point[0];
  let y0 = point[1];

  if (sampleField(terrainFields.landField, x0, y0, W, H, FW, FH) > 0) {
    return point;
  }

  // Search a small local neighborhood for the nearest land pixel.
  for (let radius = 1; radius <= 12; radius++) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > radius * radius) continue;

        const nx = clamp(x0 + dx, 0, W - 1);
        const ny = clamp(y0 + dy, 0, H - 1);

        if (sampleField(terrainFields.landField, nx, ny, W, H, FW, FH) > 0) {
          return [nx, ny];
        }
      }
    }
  }

  return point;
}

function drawRivers(g, t = 0) {
  const scale = +x("riverWidth").value;
  const animated = x("animate").value === "yes";
  const speed = +x("flowSpeed").value;

  for (const river of lastRivers) {
    const rawP = river.path;
    const w = river.widths;

    const p = smoothRiverPath(
      rawP.map(([x, y]) => ({ x, y })),
      6,
    ).map((point) => [point.x, point.y]);

    // Keep curved river sections on land.
    // Leave the final point alone when the river ends in the sea.
    for (let i = 0; i < p.length; i++) {
      const isFinalPoint = i === p.length - 1;
      const endsInSea = river.mouth?.type === "sea";

      if (isFinalPoint && endsInSea) continue;

      p[i] = keepRiverPointOnLand(p[i]);
    }

    g.save();
    g.lineCap = "round";
    g.lineJoin = "round";

    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1];
      const b = p[i];

      if (!riverSegmentOnLand(a, b)) continue;

      const isMouth = river.mouth && i >= p.length - 2;
      const wi0 = Math.min(
        w.length - 1,
        Math.floor(((i - 1) / (p.length - 1)) * (w.length - 1)),
      );

      const wi1 = Math.min(
        w.length - 1,
        Math.ceil((i / (p.length - 1)) * (w.length - 1)),
      );

      const width = (w[wi0] + w[wi1]) * 0.5 * scale * (isMouth ? 1.35 : 1);

      // Soft, terrain-integrated river channel
      g.strokeStyle = "rgba(14,78,112,.20)";
      g.lineWidth = width + 1.15;
      g.beginPath();
      g.moveTo(...p[i - 1]);
      g.lineTo(...p[i]);
      g.stroke();

      // Muted water colour, closer to the atlas ocean palette
      g.strokeStyle = "rgba(27,111,151,.78)";
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(...p[i - 1]);
      g.lineTo(...p[i]);
      g.stroke();

      // Very slight central highlight—not a hard bright-blue line
      if (width > 1.35) {
        g.strokeStyle = "rgba(150,210,216,.22)";
        g.lineWidth = Math.max(0.3, width * 0.2);
        g.beginPath();
        g.moveTo(...p[i - 1]);
        g.lineTo(...p[i]);
        g.stroke();
      }
    }

    // Soft estuary instead of a visible circular glow
    if (
      river.mouth &&
      river.mouth.type === "sea" &&
      sampleField(
        terrainFields?.landField,
        p[p.length - 1][0],
        p[p.length - 1][1],
        W,
        H,
        FW,
        FH,
      ) > -0.08
    ) {
      const q = p[p.length - 1];
      const r = w[w.length - 1] * scale * 1.3;

      g.fillStyle = "rgba(38,138,170,.22)";
      g.beginPath();
      g.ellipse(q[0], q[1], r * 1.65, r * 0.8, 0, 0, Math.PI * 2);
      g.fill();
    }

    // Restrained moving glint; remove entirely for a fully static atlas style
    if (animated && speed > 0) {
      g.save();
      g.setLineDash([0.55, 10]);
      g.lineDashOffset = -(t * 0.006 * speed) % 10.55;
      g.strokeStyle = "rgba(210,241,232,.16)";
      g.lineWidth = Math.max(0.24, scale * 0.2);

      for (let i = 1; i < p.length; i++) {
        if (!riverSegmentOnLand(p[i - 1], p[i])) continue;

        g.beginPath();
        g.moveTo(...p[i - 1]);
        g.lineTo(...p[i]);
        g.stroke();
      }

      g.restore();
    }

    g.restore();
  }
}
function redrawFrame(t) {
  if (!baseMap) return;

  const targetScale = cameraTarget.scale;
  const targetX = cameraTarget.x;
  const targetY = cameraTarget.y;

  // Smooth camera movement.
  camera.scale += (targetScale - camera.scale) * 0.14;
  camera.x += (targetX - camera.x) * 0.14;
  camera.y += (targetY - camera.y) * 0.14;

  if (cameraTarget.scale === 1) {
    camera.scale = 1;
    camera.x = 0;
    camera.y = 0;
  }

  ctx.clearRect(0, 0, cv.width, cv.height);

  ctx.save();

  // Move and zoom the whole map in world coordinates.
  ctx.translate(camera.x, camera.y);
  ctx.scale(camera.scale, camera.scale);

  // Terrain / rivers / coast.
  ctx.drawImage(baseMap, 0, 0, W, H);

  // Town marker or detailed facilities.
  waterTownRenderer.drawWaterTown(ctx);

  // Existing site points.
  if (showSites) {
    for (const s of sites) {
      ctx.fillStyle = "#24433f";
      ctx.beginPath();
      ctx.arc(s.cx, s.cy, 1.65, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  systemFeedbackRenderer.drawSystemFeedbackHud(ctx, systemReport);

  // Keep updating while camera is still moving.
  const moving =
    Math.abs(targetScale - camera.scale) > 0.002 ||
    Math.abs(targetX - camera.x) > 0.2 ||
    Math.abs(targetY - camera.y) > 0.2;

  if (moving) {
    requestAnimationFrame(redrawFrame);
  }
}

function buildNoisyWaterMask() {
  const mask = new Uint8Array(W * H);

  // Start from the current logical terrain classification.
  for (let i = 0; i < ids.length; i++) {
    const type = lastTypes[ids[i]];
    mask[i] = type === "sea" || type === "lake" ? 1 : 0;
  }

  // For every coast edge, paint a small irregular water/land transition.
  // This is cached after Apply terrain; it never runs during animation.
  for (const [edgeKey, edge] of edges) {
    const typeA = lastTypes[edge.a];
    const typeB = lastTypes[edge.b];

    const aWater = typeA === "sea" || typeA === "lake";
    const bWater = typeB === "sea" || typeB === "lake";

    if (aWater === bWater) continue;

    const line = noisyEdges.get(edgeKey);
    if (!line || line.length < 2) continue;

    const waterCell = aWater ? edge.a : edge.b;
    const waterCenter = sites[waterCell];

    for (let i = 1; i < line.length; i++) {
      const p0 = line[i - 1];
      const p1 = line[i];

      const minX = Math.max(0, Math.floor(Math.min(p0.x, p1.x) - 8));
      const maxX = Math.min(W - 1, Math.ceil(Math.max(p0.x, p1.x) + 8));
      const minY = Math.max(0, Math.floor(Math.min(p0.y, p1.y) - 8));
      const maxY = Math.min(H - 1, Math.ceil(Math.max(p0.y, p1.y) + 8));

      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const len2 = dx * dx + dy * dy || 1;

      for (let y = minY; y <= maxY; y++) {
        for (let x0 = minX; x0 <= maxX; x0++) {
          const t = clamp(((x0 - p0.x) * dx + (y - p0.y) * dy) / len2);

          const qx = p0.x + dx * t;
          const qy = p0.y + dy * t;
          const distance = Math.hypot(x0 - qx, y - qy);

          if (distance > 5) continue;

          // Determine which side of the noisy segment faces water.
          const cross = dx * (y - p0.y) - dy * (x0 - p0.x);
          const waterSide =
            dx * (waterCenter.cy - p0.y) - dy * (waterCenter.cx - p0.x);

          if (cross * waterSide > 0) {
            mask[y * W + x0] = 1;
          } else {
            mask[y * W + x0] = 0;
          }
        }
      }
    }
  }

  return mask;
}

function drawShoreline(g) {
  if (!terrainFields?.landField) return;

  const step = 2;

  g.save();
  g.strokeStyle = "rgba(39,76,74,.58)";
  g.lineWidth = 0.7;
  g.lineJoin = "round";
  g.lineCap = "round";

  for (let y = 0; y < H - step; y += step) {
    for (let xx = 0; xx < W - step; xx += step) {
      const a = sampleField(terrainFields.landField, xx, y, W, H, FW, FH);

      const b = sampleField(
        terrainFields.landField,
        xx + step,
        y,
        W,
        H,
        FW,
        FH,
      );

      const c = sampleField(
        terrainFields.landField,
        xx + step,
        y + step,
        W,
        H,
        FW,
        FH,
      );

      const d = sampleField(
        terrainFields.landField,
        xx,
        y + step,
        W,
        H,
        FW,
        FH,
      );

      const hasLand = a > 0 || b > 0 || c > 0 || d > 0;
      const hasWater = a <= 0 || b <= 0 || c <= 0 || d <= 0;

      if (!hasLand || !hasWater) continue;

      const mx = xx + step * 0.5;
      const my = y + step * 0.5;

      // A compact textured shoreline mark at each mixed land/water square.
      g.beginPath();
      g.moveTo(mx - step * 0.42, my - step * 0.2);
      g.lineTo(mx + step * 0.42, my + step * 0.2);
      g.stroke();
    }
  }

  g.restore();
}

function makeRiver(height, land, w, h, startX, startY) {
  const points = [];
  let x = startX;
  let y = startY;
  const visited = new Set();

  for (let step = 0; step < 2000; step++) {
    const i = y * w + x;

    if (!land[i]) break;
    if (visited.has(i)) break;

    visited.add(i);
    points.push({ x, y });

    let bestX = x;
    let bestY = y;
    let bestH = height[i];

    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        if (ox === 0 && oy === 0) continue;

        const nx = x + ox;
        const ny = y + oy;

        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;

        const ni = ny * w + nx;

        if (height[ni] < bestH) {
          bestH = height[ni];
          bestX = nx;
          bestY = ny;
        }
      }
    }

    if (bestX === x && bestY === y) break;

    x = bestX;
    y = bestY;
  }

  return points;
}

function draw() {
  if (!ids) return;
  let o = document.createElement("canvas");
  o.width = W;
  o.height = H;
  o.style.width = "100vw";
  o.style.height = "100vh";
  o.style.objectFit = "contain";
  o.style.display = "block";
  o.style.background = "#111";
  let g = o.getContext("2d"),
    im = g.createImageData(W, H),
    d = im.data;
  if (!terrain) {
    for (let i = 0; i < ids.length; i++) {
      let h = (C[lastTypes[ids[i]]] || C.neutral).slice(1),
        j = i * 4;
      d[j] = parseInt(h.slice(0, 2), 16);
      d[j + 1] = parseInt(h.slice(2, 4), 16);
      d[j + 2] = parseInt(h.slice(4, 6), 16);
      d[j + 3] = 255;
    }
  } else {
    let no = perlin(+x("seed").value + 177),
      mn = perlin(+x("seed").value + 911),
      wn = perlin(+x("seed").value + 1447),
      sc = +x("scale").value,
      rel = +x("relief").value,
      moBase = +x("moisture").value,
      blend = +x("blend").value,
      sun = (+x("sun").value * Math.PI) / 180,
      lx = Math.cos(sun),
      ly = Math.sin(sun),
      power = +x("light").value,
      shore = +x("shore").value,
      water = new Uint8Array(W * H),
      sea = new Uint8Array(W * H),
      lake = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      for (let xx = 0; xx < W; xx++) {
        const i = y * W + xx;
        const tt = lastTypes[ids[i]];

        // Continuous, smoothed land boundary from the cached field.
        const landValue = sampleField(
          terrainFields?.landField,
          xx,
          y,
          W,
          H,
          FW,
          FH,
        );

        const visualLand = landValue > 0;

        const lakeValue = sampleField(
          terrainFields?.lakeField,
          xx,
          y,
          W,
          H,
          FW,
          FH,
        );

        const visualLake = !visualLand && lakeValue > 0;

        water[i] = !visualLand;
        lake[i] = visualLake;
        sea[i] = !visualLand && !visualLake;
      }
    }

    let shoreDist = distanceField(water, W, H),
      seaDist = distanceField(sea, W, H),
      lakeDist = distanceField(lake, W, H),
      hs = new Float32Array(W * H),
      ms = new Float32Array(W * H);

    for (let y = 0; y < H; y++) {
      for (let xx = 0; xx < W; xx++) {
        const i = y * W + xx;
        const ci = ids[i];

        let wx =
            fb(wn, xx / (sc * 0.85) + 13, y / (sc * 0.85) - 21) * sc * 0.34,
          wy = fb(wn, xx / (sc * 0.85) - 47, y / (sc * 0.85) + 31) * sc * 0.34,
          px = xx + wx,
          py = y + wy,
          n = fb(no, px / sc, py / sc),
          ridge =
            1 - Math.abs(fb(no, px / (sc * 0.54) + 17, py / (sc * 0.54) - 13)),
          base = terrainFields?.elevationField
            ? sampleField(terrainFields.elevationField, xx, y, W, H, FW, FH)
            : cellElevation
              ? cellElevation[ci]
              : 0.35,
          mountains = terrainFields?.mountainField
            ? sampleField(terrainFields.mountainField, xx, y, W, H, FW, FH)
            : 0,
          inland = clamp((base - 0.18) / 0.82, 0, 1);

        const mountainMask = clamp((mountains - 0.22) / 0.78, 0, 1);

        const h = base + mountains * inland * 0.16 * rel + n * 0.012 * rel;

        hs[i] = clamp(h);
        let localM = terrainFields?.moistureField
          ? sampleField(terrainFields.moistureField, xx, y, W, H, FW, FH)
          : cellMoisture
            ? cellMoisture[ci]
            : 0.5;
        ms[i] = clamp(
          localM * 0.62 +
            moBase * 0.23 +
            (fb(mn, (px + 37) / (sc * 0.73), (py - 23) / (sc * 0.73)) * 0.5 +
              0.5) *
              0.18,
        );
      } // closes: for (let xx ...)
    } // closes: for (let y ...)

    // hs[] now contains the finished terrain height.
    // water[] is already available: 0 = land, 1 = sea or lake.

    const riverMask = new Uint8Array(W * H);
    const riverBank = new Float32Array(W * H);

    const riverScale = +x("riverWidth").value;

    // Paint your actual Step 2 river paths into the pixel mask.
    for (const river of lastRivers) {
      const points = smoothRiverPath(
        river.path.map(([x, y]) => ({ x, y })),
        6,
      );

      // Paint every segment, not isolated point stamps.
      for (let p = 1; p < points.length; p++) {
        const a = points[p - 1];
        const b = points[p];

        const midLand = sampleField(
          terrainFields.landField,
          (a.x + b.x) * 0.5,
          (a.y + b.y) * 0.5,
          W,
          H,
          FW,
          FH,
        );

        const aLand =
          sampleField(terrainFields.landField, a.x, a.y, W, H, FW, FH) > 0;
        const bLand =
          sampleField(terrainFields.landField, b.x, b.y, W, H, FW, FH) > 0;

        // Both endpoints are offshore: do not draw anything.
        if (!aLand && !bLand) {
          continue;
        }

        const wi = Math.min(
          river.widths.length - 1,
          Math.round(
            (p / Math.max(1, points.length - 1)) * (river.widths.length - 1),
          ),
        );

        const progress = p / Math.max(1, points.length - 1);

        // No widening until the final 18% of the path.
        // At the end, the channel is up to 38% wider.
        const mouthWiden = 1 + smooth(0.82, 1.0, progress) * 0.38;

        const width = Math.max(1, river.widths[wi] * riverScale * mouthWiden);

        const dx = b.x - a.x;
        const dy = b.y - a.y;

        // One stamp per pixel of segment length: no dotted gaps.
        const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)));

        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const cx = Math.round(a.x + dx * t);
          const cy = Math.round(a.y + dy * t);

          const landValue = sampleField(
            terrainFields.landField,
            cx,
            cy,
            W,
            H,
            FW,
            FH,
          );

          const lakeValue = sampleField(
            terrainFields.lakeField,
            cx,
            cy,
            W,
            H,
            FW,
            FH,
          );

          const hereLand = landValue > 0;
          const hereLake = lakeValue > 0;

          // The river may be painted only on visible land.
          // The first lake/ocean pixel is the visual mouth: stop there.
          if (!hereLand) {
            break;
          }

          const atMouth = p >= points.length - 2;

          const waterRadius = Math.ceil(width * (atMouth ? 0.8 : 0.72));
          const bankRadius = Math.ceil(width * 5 + 5);

          // Fill the actual river channel.
          for (let oy = -waterRadius; oy <= waterRadius; oy++) {
            for (let ox = -waterRadius; ox <= waterRadius; ox++) {
              const rx = cx + ox;
              const ry = cy + oy;

              if (rx < 0 || rx >= W || ry < 0 || ry >= H) continue;

              if (Math.hypot(ox, oy) <= width * 0.72) {
                riverMask[ry * W + rx] = 1;
              }
            }
          }

          // Create a broad, fading damp-bank influence.
          for (let oy = -bankRadius; oy <= bankRadius; oy++) {
            for (let ox = -bankRadius; ox <= bankRadius; ox++) {
              const bx = cx + ox;
              const by = cy + oy;

              if (bx < 0 || bx >= W || by < 0 || by >= H) continue;

              const distance = Math.hypot(ox, oy);

              if (distance > bankRadius) continue;

              const influence = 1 - distance / bankRadius;
              const bi = by * W + bx;

              riverBank[bi] = Math.max(riverBank[bi], influence);
            }
          }
        }
      }
    }

    const riverDist = distanceField(riverMask, W, H);

    for (let i = 0; i < W * H; i++) {
      if (!riverMask[i]) continue;

      const carve = 0.004 + riverBank[i] * 0.006;

      hs[i] = Math.max(0, hs[i] - carve);
    }

    for (let y = 0; y < H; y++) {
      for (let xx = 0; xx < W; xx++) {
        let i = y * W + xx,
          isRiver = riverMask[i] === 1,
          isLake = lake[i] === 1,
          isRiverWater = isRiver && !isLake,
          isWater = water[i] === 1 || isRiver,
          riverBankAmount = riverBank[i],
          di = shoreDist[i],
          hx =
            hs[y * W + Math.min(W - 1, xx + 1)] -
            hs[y * W + Math.max(0, xx - 1)],
          hy =
            hs[Math.min(H - 1, y + 1) * W + xx] -
            hs[Math.max(0, y - 1) * W + xx],
          diff = Math.max(
            0,
            (-hx * lx - hy * ly + 0.11) / Math.hypot(hx, hy, 0.11),
          ),
          nearWater = 1 - smooth(shore * 0.85, shore * 4.5, di),
          col;

        const textureWarpX =
          fb(wn, xx / (sc * 0.72) + 57, y / (sc * 0.72) - 33) * sc * 0.22;

        const textureWarpY =
          fb(wn, xx / (sc * 0.72) - 81, y / (sc * 0.72) + 19) * sc * 0.22;

        const detail = fb(
          no,
          (xx + textureWarpX) / (sc * 0.24) + 99,
          (y + textureWarpY) / (sc * 0.24) - 41,
        );

        const coastValue = sampleField(
          terrainFields?.landField,
          xx,
          y,
          W,
          H,
          FW,
          FH,
        );

        if (isWater) {
          const waterNoise = fb(
            mn,
            xx / (sc * 0.45) + 18,
            y / (sc * 0.45) - 24,
          );

          let depth = isRiverWater
            ? riverDist[i]
            : isLake
              ? lakeDist[i]
              : seaDist[i];

          // Keep rivers stable and shallow; ocean/lakes retain their depth noise.
          if (!isRiverWater) {
            depth = Math.max(0, depth + waterNoise * shore * 0.45);
          }

          let foam = isRiverWater
              ? [224, 225, 174]
              : isLake
                ? [224, 225, 174]
                : [231, 220, 159],
            shallow = isRiverWater
              ? [116, 202, 207]
              : isLake
                ? [116, 202, 207]
                : [65, 185, 203],
            mid = isRiverWater
              ? [38, 138, 174]
              : isLake
                ? [38, 138, 174]
                : [18, 126, 177],
            deep = isRiverWater
              ? [18, 86, 137]
              : isLake
                ? [18, 86, 137]
                : [4, 66, 133],
            foamBand = isRiverWater
              ? 1 - smooth(0.25, 1.15, depth)
              : 1 - smooth(0.4, shore * 0.36, depth),
            shallowToMid = isRiverWater
              ? smooth(0.75, 2.0, depth)
              : smooth(shore * 0.55, shore * 1.8, depth),
            midToDeep = isRiverWater
              ? smooth(2.0, 4.0, depth)
              : smooth(shore * 1.8, shore * 5.4, depth);
          col = mix(shallow, mid, shallowToMid);
          col = mix(col, deep, midToDeep);
          col = mix(col, foam, foamBand * 0.58);
          let ripple =
            0.93 +
            fb(no, xx / (sc * 0.18), y / (sc * 0.18)) * 0.055 +
            fb(mn, xx / (sc * 0.72), y / (sc * 0.72)) * 0.035;
          col = col.map((v) => v * ripple);
          col = mix(
            col,
            [225, 248, 240],
            Math.pow(diff, 15) * 0.22 * (1 - midToDeep),
          );
        } else {
          const region = terrainFields?.biomeField
            ? sampleField(terrainFields.biomeField, xx, y, W, H, FW, FH)
            : 0;

          const jitterWarpX =
            fb(no, xx / (sc * 0.76) + 23, y / (sc * 0.76) - 91) * sc * 0.16;

          const jitterWarpY =
            fb(no, xx / (sc * 0.76) - 59, y / (sc * 0.76) + 37) * sc * 0.16;

          const jitter = fb(
            wn,
            (xx + jitterWarpX) / (sc * 0.28) - 73,
            (y + jitterWarpY) / (sc * 0.28) + 48,
          );

          const h = clamp(
            hs[i] + jitter * 0.045 + detail * 0.018 + region * 0.018,
          );

          const m = clamp(
            ms[i] + jitter * 0.085 - detail * 0.02 + region * 0.055,
          );

          const nearCoast = clamp((0.28 - coastValue) / 0.28, 0, 1);

          const beachMask =
            nearCoast * smooth(0.34, 0.16, h) * smooth(0.68, 0.42, m);

          const marshMask =
            nearCoast * smooth(0.46, 0.22, h) * smooth(0.42, 0.72, m);

          const cliffMask =
            nearCoast * smooth(0.38, 0.72, diff) * smooth(0.2, 0.55, h);

          const mountainValue = terrainFields?.mountainField
            ? sampleField(terrainFields.mountainField, xx, y, W, H, FW, FH)
            : 0;

          const rockMountainMask = clamp((mountainValue - 0.22) / 0.78, 0, 1);

          const steepness = clamp(Math.hypot(hx, hy) * 9, 0, 1);

          const rockMask = rockMountainMask * smooth(0.28, 0.62, steepness);

          const land = biome(h, m, detail, nearWater, blend);

          const groundWarpX =
            fb(wn, xx / (sc * 0.8) + 131, y / (sc * 0.8) - 47) * sc * 0.2;

          const groundWarpY =
            fb(wn, xx / (sc * 0.8) - 61, y / (sc * 0.8) + 83) * sc * 0.2;

          const ground =
            0.94 +
            fb(
              mn,
              (xx + groundWarpX) / (sc * 0.18) + 5,
              (y + groundWarpY) / (sc * 0.18) - 9,
            ) *
              0.035;

          col = land.map((v) => v * ground);
          if (rockMask > 0.01) {
            col = mix(col, [116, 108, 92], rockMask * 0.36);
          }

          // Add this here: snow only on the highest peaks.
          const snowMask = smooth(0.9, 0.98, h);

          if (snowMask > 0.01) {
            col = mix(col, [235, 238, 228], snowMask * 0.78);
          }

          if (beachMask > 0.01) {
            col = mix(col, [209, 193, 139], beachMask * 0.68);
          }

          if (marshMask > 0.01) {
            col = mix(col, [91, 121, 88], marshMask * 0.42);
          }

          if (cliffMask > 0.01) {
            col = mix(col, [111, 103, 80], cliffMask * 0.48);
          }
        }

        // Light sandy tint immediately inside the field-defined coast.
        if (!isWater && coastValue < 0.18) {
          const beach = clamp((0.18 - coastValue) / 0.18, 0, 1);

          col = [
            lerp(col[0], 207, beach * 0.42),
            lerp(col[1], 190, beach * 0.37),
            lerp(col[2], 132, beach * 0.22),
          ];
        }

        // Subtle pale foam immediately outside the coast.
        if (isWater && di < 4) {
          const foam = clamp((4 - di) / 4, 0, 1);

          col = [
            lerp(col[0], 184, foam * 0.2),
            lerp(col[1], 214, foam * 0.2),
            lerp(col[2], 200, foam * 0.16),
          ];
        }

        if (!isWater && !isRiver && riverBankAmount > 0) {
          const bank = smooth(0.06, 0.88, riverBankAmount);

          // `hx` and `hy` exist in this outer render loop,
          // so calculate slope here instead.
          const bankSteepness = clamp(Math.hypot(hx, hy) * 9, 0, 1);

          // Keep the bank effect mostly in gentle terrain.
          const floodplain = bank * (1 - bankSteepness);

          col = [
            lerp(col[0], 77, floodplain * 0.13),
            lerp(col[1], 119, floodplain * 0.16),
            lerp(col[2], 77, floodplain * 0.1),
          ];
        }

        const slope = Math.hypot(hx, hy);

        const relief = clamp(slope * 8, 0, 1);

        let shade = 0.61 + diff * power * 0.58 + relief * 0.1,
          j = i * 4;

        d[j] = clamp(col[0] * shade, 0, 255);
        d[j + 1] = clamp(col[1] * shade, 0, 255);
        d[j + 2] = clamp(col[2] * shade, 0, 255);
        d[j + 3] = 255;
      } // closes: second xx loop
    } // closes: second y loop
  } // closes: else { ... terrain

  g.putImageData(im, 0, 0);

  if (terrain) {
    drawShoreline(g);
  } else {
    drawCellBoundaries(g);

    drawRivers(g, flowTick);
  }

  baseMap = o;
  redrawFrame(flowTick);
} // closes: function draw()
function animate(t) {
  flowTick = t;

  const riversAreAnimated =
    x("animate").value === "yes" &&
    +x("flowSpeed").value > 0;

  const pipesShouldAnimate =
    townZoomed &&
    playerPipes.length > 0;

  if (riversAreAnimated || pipesShouldAnimate) {
    redrawFrame(t);
  }

  requestAnimationFrame(animate);
}
function sync() {
  for (let id of [
    "seed",
    "count",
    "weight",
    "relax",
    "masses",
    "lakes",
    "rivers",
    "riverWidth",
    "flowSpeed",
    "scale",
    "relief",
    "moisture",
    "blend",
    "sun",
    "light",
    "shore",
  ])
    x(id + "Out").textContent = x(id).value;
  x("landOut").textContent = x("land").value;
}
for (let id of [
  "seed",
  "count",
  "weight",
  "relax",
  "masses",
  "lakes",
  "rivers",
  "land",
])
  x(id).oninput = sync;
for (let id of ["riverWidth", "flowSpeed"])
  x(id).oninput = () => {
    sync();
    redrawFrame(flowTick);
  };
for (let id of [
  "scale",
  "relief",
  "moisture",
  "blend",
  "sun",
  "light",
  "shore",
])
  x(id).oninput = () => {
    sync();
    if (terrain) render();
  };
x("make").onclick = () => {
  sync();
  generate();
};
x("newseed").onclick = () => {
  x("seed").value = 1 + Math.floor(Math.random() * 99999);
  sync();
};
x("label").onclick = () => {
  sync();
  apply();
};
x("clear").onclick = () => {
  if (ids) {
    lastTypes = Array(sites.length).fill("neutral");
    lastRivers = [];
    cellElevation = cellMoisture = null;
    terrain = false;
    baseMap = null;
    draw();
    x("stats").textContent = sites.length + " unlabeled cells.";
  }
};
x("render").onclick = () => {
  sync();
  render();
};
x("sites").onclick = () => {
  showSites = !showSites;
  x("sites").textContent = showSites ? "Hide sites" : "Show sites";
  redrawFrame(flowTick);
};
x("merge").onchange = () => {
  baseMap = null;
  draw();
};
x("animate").onchange = () => redrawFrame(flowTick);
sync();
generate();
requestAnimationFrame(animate);

setupFullscreenControl(
  x("fullscreenButton"),
  x("mapWrap"),
);

setupResolutionControl({
  resolutionSelect: x("resolution"),
  setCanvasSize: (width, height) => {
    W = width;
    H = height;
    cv.width = W;
    cv.height = H;
  },
  regenerate: () => {
    x("make").click();
  },
  applyTerrain: () => {
    x("label").click();
  },
  renderAtlas: () => {
    x("render").click();
  },
});

const cloudLayer = x("cloudLayer");
const cloudsButton = x("cloudsButton");
const cloudDensity = x("cloudDensity");
const cloudDensityOut = x("cloudDensityOut");
const cloudTools = createCloudTools(cloudLayer, cloudDensity);
setupCloudControls({
  cloudLayer,
  cloudsButton,
  cloudDensity,
  cloudDensityOut,
  cloudTools,
});

x("makeTown").onclick = waterTownLifecycle.generateWaterTown;

x("clearTown").onclick = waterTownLifecycle.clearWaterTown;

x("townLabels").onchange = () => {
  redrawFrame(flowTick);
};

const pipeHud = x("pipeHud");
setupPipeToolbar({
  onToolChange: (pipeType) => {
    activePipeTool = pipeType;
    pipeStartFacility = null;
    selectedFacility = null;

    const pipeToolMessages = {
      blackwater:
        "Wastewater selected: connect a house to the water-treatment plant.",
      recycled:
        "Reclaimed water selected: connect treatment or storage to a non-potable use.",
      treated:
        "Treated surplus selected: connect the plant to a safe environmental outlet.",
      erase: "Eraser selected: click directly on a pipe to remove that connection.",
    };

    x("stats").textContent = pipeToolMessages[pipeType];

    redrawFrame(flowTick);
  },
});

setupRunSystemButton(x("runWaterSystem"), waterSystemRunner.runWaterSystem);

setupMapInteractions({
  canvas: cv,
  getBaseMap: () => baseMap,
  getCameraTarget: () => cameraTarget,
  getTownZoomed: () => townZoomed,
  setTownZoomed: (value) => {
    townZoomed = value;
  },
  mapCameraHelpers,
  facilityGeometryTools,
  getWaterTown: () => waterTown,
  getIsDraggingMap: () => isDraggingMap,
  setIsDraggingMap: (value) => {
    isDraggingMap = value;
  },
  dragStart,
  getHoveredFacility: () => hoveredFacility,
  setHoveredFacility: (value) => {
    hoveredFacility = value;
  },
  setSelectedFacility: (value) => {
    selectedFacility = value;
  },
  getActivePipeTool: () => activePipeTool,
  getPipeStartFacility: () => pipeStartFacility,
  setPipeStartFacility: (value) => {
    pipeStartFacility = value;
  },
  getPlayerPipes: () => playerPipes,
  setPlayerPipes: (value) => {
    playerPipes = value;
  },
  setSystemReport: (value) => {
    systemReport = value;
  },
  playerPipeTools,
  setStats: (message) => {
    x("stats").textContent = message;
  },
  redrawFrame: () => redrawFrame(flowTick),
});


(function setupWaterAdvisorUi() {
  const button = document.querySelector(
    "#askWaterAdvisor",
  );

  const card = document.querySelector(
    "#waterAdvisorCard",
  );

  const headline = document.querySelector(
    "#waterAdvisorHeadline",
  );

  const hintText = document.querySelector(
    "#waterAdvisorHint",
  );

  const voiceToggleButton = document.querySelector(
  "#toggleAdvisorVoice",
);

const speechSupported =
  "speechSynthesis" in window &&
  "SpeechSynthesisUtterance" in window;

let advisorVoiceEnabled = true;
let advisorVoices = [];

function loadAdvisorVoices() {
  if (!speechSupported) {
    return;
  }

  advisorVoices = window.speechSynthesis.getVoices();
}

function chooseAdvisorVoice() {
  /*
    We prefer voices that tend to sound less robotic on common systems.

    This cannot create a premium character voice; it only selects the nicest
    voice that the player already has installed.
  */
  const englishVoices = advisorVoices.filter((voice) =>
    voice.lang.toLowerCase().startsWith("en"),
  );

  const preferredVoiceNames = [
    "Google UK English Female",
    "Google US English",
    "Microsoft Aria Online",
    "Microsoft Jenny Online",
    "Microsoft Ava Online",
    "Microsoft Sonia Online",
    "Samantha",
    "Karen",
    "Moira",
    "Tessa",
    "Zira",
    "Ava",
    "Jenny",
    "Aria",
  ];

  for (const preferredName of preferredVoiceNames) {
    const matchingVoice = englishVoices.find((voice) =>
      voice.name
        .toLowerCase()
        .includes(preferredName.toLowerCase()),
    );

    if (matchingVoice) {
      return matchingVoice;
    }
  }

  /*
    “Online” browser voices are often more natural than legacy local voices.
    Use them only when a preferred voice was not available.
  */
  return (
    englishVoices.find((voice) =>
      /natural|neural|online|enhanced|premium/i.test(
        voice.name,
      ),
    ) ||
    englishVoices.find((voice) => voice.localService) ||
    englishVoices.find((voice) => voice.default) ||
    englishVoices[0] ||
    advisorVoices.find((voice) => voice.default) ||
    advisorVoices[0] ||
    null
  );
}

function makeSpeechFriendlyText(hint) {
  const headline = String(hint?.headline || "")
    .replace(/[.!?]+$/g, "")
    .trim();

  const message = String(hint?.hint || "")
    .replace(/\s+/g, " ")
    .trim();

  const opening =
    hint?.severity === "success"
      ? "Yay! "
      : hint?.severity === "warning"
        ? "You are doing really well. Here is one little clue. "
        : "Let us explore together. ";

  const titlePart = headline
    ? `${headline}. `
    : "";

  /*
    Commas and full stops create brief pauses in browser speech.
    Avoid long paragraphs: short sentences sound much more natural.
  */
  return `${opening}${titlePart}${message}`
    .replace(/\s+/g, " ")
    .trim();
}

function speakAdvisorHint(hint) {
  if (!speechSupported || !advisorVoiceEnabled) {
    return;
  }

  stopAdvisorSpeech();

  const text = makeSpeechFriendlyText(hint);

  if (!text) {
    return;
  }

  window.setTimeout(() => {
    const utterance = new SpeechSynthesisUtterance(text);
    const selectedVoice = chooseAdvisorVoice();

    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    utterance.lang = selectedVoice?.lang || "en-US";
    utterance.rate = 0.94;
    utterance.pitch = 1.06;
    utterance.volume = 0.74;

    utterance.onstart = () => {
      button.classList.add("water-advisor-speaking");
    };

    utterance.onend = () => {
      button.classList.remove("water-advisor-speaking");
    };

    utterance.onerror = (event) => {
      button.classList.remove("water-advisor-speaking");

      if (
        event.error !== "interrupted" &&
        event.error !== "canceled"
      ) {
        console.warn(
          "Water Advisor voice could not speak:",
          event.error,
        );
      }
    };

    window.speechSynthesis.speak(utterance);
  }, 80);
}

function stopAdvisorSpeech() {
  if (!speechSupported) {
    return;
  }

  window.speechSynthesis.cancel();
}

function updateVoiceToggle() {
  if (!voiceToggleButton) {
    return;
  }

  if (!speechSupported) {
    voiceToggleButton.disabled = true;
    voiceToggleButton.textContent = "🔇";
    voiceToggleButton.title =
      "Voice is not supported in this browser";
    voiceToggleButton.setAttribute(
      "aria-label",
      "Voice is not supported in this browser",
    );

    return;
  }

  voiceToggleButton.textContent = advisorVoiceEnabled
    ? "🔊"
    : "🔇";

  voiceToggleButton.title = advisorVoiceEnabled
    ? "Turn Water Advisor voice off"
    : "Turn Water Advisor voice on";

  voiceToggleButton.setAttribute(
    "aria-label",
    voiceToggleButton.title,
  );

  voiceToggleButton.setAttribute(
    "aria-pressed",
    String(advisorVoiceEnabled),
  );
}

loadAdvisorVoices();

if (speechSupported) {
  window.speechSynthesis.addEventListener(
    "voiceschanged",
    loadAdvisorVoices,
  );
}

updateVoiceToggle();

voiceToggleButton?.addEventListener("click", () => {
  advisorVoiceEnabled = !advisorVoiceEnabled;

  if (!advisorVoiceEnabled) {
    stopAdvisorSpeech();
  }

  updateVoiceToggle();
});

  const closeButton = document.querySelector(
    "#closeWaterAdvisor",
  );

  if (!button || !card || !headline || !hintText) {
    return;
  }

function showHint(hint, { speak = false } = {}) {
  headline.textContent =
    hint.headline || "Water Advisor";

  hintText.textContent =
    hint.hint || "Review the current water routes.";

  /*
    This can remain here even if the card is hidden with CSS:
    it provides accessibility/fallback content.
  */
  card.hidden = false;

  if (speak) {
    speakAdvisorHint(hint);
  }
}

  function getSetValues(value) {
    if (value instanceof Set) {
      return [...value];
    }

    if (Array.isArray(value)) {
      return value;
    }

    return [];
  }

  function buildGameFacts() {
  const facilities = Array.isArray(waterTown?.facilities)
    ? waterTown.facilities
    : [];

  const pipeFacts = playerPipes.map((pipe) => ({
    id: String(pipe.id || ""),
    fromId: String(pipe.fromId || ""),
    toId: String(pipe.toId || ""),
    type: String(pipe.type || ""),
  }));

  const facilityFacts = facilities.map((facility) => ({
    id: String(facility.id || ""),
    type: String(facility.type || ""),
    label: String(
      facility.label ||
        facility.name ||
        facility.type ||
        facility.id ||
        "water place",
    ),
  }));

  const reportProblems = Array.isArray(
    systemReport?.problems,
  )
    ? systemReport.problems.map(String)
    : [];

  const warningPipeIds = getSetValues(
    systemReport?.warningPipeIds,
  ).map(String);

  const correctPipeIds = getSetValues(
    systemReport?.correctPipeIds,
  ).map(String);

  const facts = {
    objective:
      "Build a safe water-reuse journey. Send wastewater to the treatment plant, send recycled water to suitable uses, and send treated water safely to nature.",

    townReady: Boolean(waterTown),

    /*
      True before the player presses ▶ Run Water System.
      This tells the advisor not to pretend it knows validation results yet.
    */
    hasRunSystem: Boolean(systemReport),

    isSolved: Boolean(systemReport?.isSolved),

    pipeCount: pipeFacts.length,

    facilities: facilityFacts,

    /*
      These are the actual live player connections.
    */
    pipes: pipeFacts,

    /*
      These come from the real validator only after ▶ has run.
    */
    problems: reportProblems,
    warningPipeIds,
    correctPipeIds,
  };

  /*
    Essential temporary diagnostic:
    Open DevTools → Console, click ✦, and confirm that pipeCount and pipes
    change immediately when you add/remove pipes.
  */
  console.log(
    "Water Advisor is receiving live game facts:",
    facts,
  );

  return facts;
}

  async function askAdvisor() {
  const advisor = window.WaterTownLocalAdvisor;

  if (!advisor) {
    showHint({
      headline: "Advisor starting",
      hint:
        "The local advisor script is still loading. Wait a moment, then try again.",
    });

    return;
  }

  const facts = buildGameFacts();

  button.disabled = true;
  button.textContent = "…";

  try {
    showHint({
      headline: "Water Advisor",
      hint: advisor.isSupported()
        ? "Preparing a private local hint…"
        : "Using the built-in water-system hint…",
    });

    const hint = await advisor.getHint(
      facts,
      ({ text, progress }) => {
        const percent =
          typeof progress === "number"
            ? ` ${Math.round(progress * 100)}%`
            : "";

        showHint({
          headline: "Water Advisor",
          hint: `${text}${percent}`,
        });
      },
    );

    showHint(hint, { speak: true });

  } catch (error) {
    console.error("Advisor button error:", error);

    showHint({
      headline: "Water Advisor",
      hint:
        "The local model could not start. The game’s normal hint system is still available.",
    });
  } finally {
    /*
      This always runs—even after a 404, model error, or JavaScript error.
    */
    button.disabled = false;
    button.textContent = "✦";
  }
}

  button.addEventListener("click", askAdvisor);

  closeButton?.addEventListener("click", () => {
    card.hidden = true;
    stopAdvisorSpeech();
  });
})();