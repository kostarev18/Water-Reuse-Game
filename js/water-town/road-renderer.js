//js/water-town/road-renderer.js

function createTownRoadRenderer(getSeed) {
  function drawTownRoads(context, roads) {
    if (!roads?.length) return;

    function makeRoadPath(points, seed) {
      const random = rng(seed);

      context.beginPath();
      context.moveTo(points[0].x, points[0].y);

      for (let index = 1; index < points.length; index++) {
        const previous = points[index - 1];
        const current = points[index];

        const dx = current.x - previous.x;
        const dy = current.y - previous.y;
        const length = Math.hypot(dx, dy) || 1;

        const normalX = -dy / length;
        const normalY = dx / length;

        const bend =
          (random() - 0.5) * Math.min(7, length * 0.13);

        const controlX =
          (previous.x + current.x) * 0.5 + normalX * bend;

        const controlY =
          (previous.y + current.y) * 0.5 + normalY * bend;

        context.quadraticCurveTo(controlX, controlY, current.x, current.y);
      }
    }

    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";

    for (let index = 0; index < roads.length; index++) {
      const road = roads[index];

      const width =
        road.kind === "main"
          ? 5.2
          : road.kind === "secondary"
            ? 3.5
            : road.kind === "service"
              ? 2.8
              : 2.05;

      const seed = getSeed() + 22031 + index * 733;

      makeRoadPath(road.points, seed);
      context.strokeStyle =
        road.kind === "main"
          ? "rgba(190, 154, 92, 0.88)"
          : "rgba(184, 151, 96, 0.78)";
      context.lineWidth = width;
      context.stroke();

      makeRoadPath(road.points, seed);
      context.strokeStyle = "rgba(121, 96, 59, 0.16)";
      context.lineWidth = Math.max(0.45, width * 0.18);
      context.setLineDash([1.4, 7.5]);
      context.lineDashOffset = -(seed % 9);
      context.stroke();
      context.setLineDash([]);
    }

    context.restore();
  }

  function drawTownOverviewRoads(context, roads) {
    if (!roads?.length) return;

    function drawPath(points) {
      if (!points?.length) return;

      context.beginPath();
      context.moveTo(points[0].x, points[0].y);

      for (let index = 1; index < points.length; index++) {
        const previous = points[index - 1];
        const current = points[index];

        const controlX = (previous.x + current.x) * 0.5;
        const controlY = (previous.y + current.y) * 0.5;

        context.quadraticCurveTo(
          controlX,
          controlY,
          current.x,
          current.y,
        );
      }

      context.stroke();
    }

    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";

    for (const road of roads) {
      context.strokeStyle =
        road.kind === "main"
          ? "rgba(92, 86, 65, 0.86)"
          : "rgba(109, 101, 77, 0.68)";

      context.lineWidth =
        road.kind === "main"
          ? 2.6
          : road.kind === "service"
            ? 1.7
            : 1.25;

      drawPath(road.points);
    }

    context.restore();
  }

  return {
    drawTownRoads,
    drawTownOverviewRoads,
  };
}