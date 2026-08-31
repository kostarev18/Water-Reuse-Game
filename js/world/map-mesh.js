function createMapMeshTools(dependencies) {
  const {
    getSites,
    getDelaunay,
    getVoronoi,
    getWidth,
    getHeight,
    setDelaunay,
    setVoronoi,
  } = dependencies;

  function buildMesh() {
    const sites = getSites();
    const width = getWidth();
    const height = getHeight();

    const delaunay = d3.Delaunay.from(
      sites,
      (site) => site.x,
      (site) => site.y,
    );

    const voronoi = delaunay.voronoi([0, 0, width, height]);

    setDelaunay(delaunay);
    setVoronoi(voronoi);
  }

  function raster() {
    const delaunay = getDelaunay();
    const width = getWidth();
    const height = getHeight();

    const output = new Uint16Array(width * height);
    let hint = 0;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        hint = delaunay.find(x, y, hint);
        output[y * width + x] = hint;
      }
    }

    return output;
  }

  function buildVoronoiEdges() {
    const sites = getSites();
    const voronoi = getVoronoi();
    const cornerIds = new Map();
    const corners = [];
    const edgeOwners = new Map();

    function getCorner(point) {
      const cornerKey = pointKey(point);

      if (!cornerIds.has(cornerKey)) {
        cornerIds.set(cornerKey, corners.length);
        corners.push({
          x: point[0],
          y: point[1],
        });
      }

      return cornerIds.get(cornerKey);
    }

    for (let index = 0; index < sites.length; index++) {
      const polygon = voronoi.cellPolygon(index);

      if (!polygon) continue;

      for (let pointIndex = 0; pointIndex < polygon.length - 1; pointIndex++) {
        const cornerA = getCorner(polygon[pointIndex]);
        const cornerB = getCorner(polygon[pointIndex + 1]);

        const cornerEdgeKey =
          cornerA < cornerB
            ? `${cornerA}|${cornerB}`
            : `${cornerB}|${cornerA}`;

        if (!edgeOwners.has(cornerEdgeKey)) {
          edgeOwners.set(cornerEdgeKey, []);
        }

        edgeOwners.get(cornerEdgeKey).push(index);
      }
    }

    const edges = new Map();

    for (const [cornerEdgeKey, owners] of edgeOwners) {
      if (owners.length !== 2) continue;

      const [a, b] = owners;
      const [c0, c1] = cornerEdgeKey.split("|").map(Number);

      edges.set(key(a, b), {
        a,
        b,
        c0,
        c1,
        x: (corners[c0].x + corners[c1].x) * 0.5,
        y: (corners[c0].y + corners[c1].y) * 0.5,
      });
    }

    return {
      corners,
      edges,
    };
  }

  return {
    buildMesh,
    raster,
    buildVoronoiEdges,
  };
}