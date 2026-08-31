//js/water-town/noisy-edges.js

function createNoisyEdgeTools(state) {
  const {
    getSites,
    getEdges,
    getMapCorners,
    setNoisyEdges,
  } = state;

  function makeNoisyEdge(p0, p1, centerA, centerB, edgeKey) {
    const random = rng(edgeSeed(edgeKey));
    const points = [];

    function split(a, b, centerStart, centerEnd, depth) {
      if (depth === 0) {
        points.push(a);
        return;
      }

      const middle = {
        x: (a.x + b.x) * 0.5,
        y: (a.y + b.y) * 0.5,
      };

      const amount = 0.5 + (random() - 0.5) * 0.25;

      const center = {
        x: centerStart.x + (centerEnd.x - centerStart.x) * amount,
        y: centerStart.y + (centerEnd.y - centerStart.y) * amount,
      };

      const blend = 0.3 + (random() - 0.5) * 0.12;

      const pivot = {
        x: middle.x + (center.x - middle.x) * blend,
        y: middle.y + (center.y - middle.y) * blend,
      };

      const centerMiddle = {
        x: (centerStart.x + centerEnd.x) * 0.5,
        y: (centerStart.y + centerEnd.y) * 0.5,
      };

      split(a, pivot, centerStart, centerMiddle, depth - 1);
      split(pivot, b, centerMiddle, centerEnd, depth - 1);
    }

    split(p0, p1, centerA, centerB, 2);
    points.push(p1);

    return points;
  }

  function rebuildNoisyEdges() {
    const nextNoisyEdges = new Map();
    const edges = getEdges();
    const corners = getMapCorners();
    const sites = getSites();

    for (const [edgeKey, edge] of edges) {
      const p0 = corners[edge.c0];
      const p1 = corners[edge.c1];
      const centerA = sites[edge.a];
      const centerB = sites[edge.b];

      nextNoisyEdges.set(
        edgeKey,
        makeNoisyEdge(p0, p1, centerA, centerB, edgeKey),
      );
    }

    setNoisyEdges(nextNoisyEdges);
  }

  return {
    rebuildNoisyEdges,
  };
}