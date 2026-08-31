//js/water-town/overview-renderer.js

function createTownOverviewRenderer(drawOverviewRoads) {
  function drawTownOverview(context, town) {
    if (!town) return;

    const compactScale = 0.45;

    function compactPoint(point) {
      return {
        x: town.x + (point.x - town.x) * compactScale,
        y: town.y + (point.y - town.y) * compactScale,
      };
    }

    function compactRoad(road) {
      return {
        ...road,
        points: road.points.map(compactPoint),
      };
    }

    const compactRoads = (town.roads || []).map(compactRoad);

    context.save();

    context.fillStyle = "rgba(248, 227, 174, 0.68)";
    context.beginPath();
    context.ellipse(
      town.x,
      town.y,
      64,
      43,
      -0.25,
      0,
      Math.PI * 2,
    );
    context.fill();

    drawOverviewRoads(context, compactRoads);

    for (const facility of town.facilities) {
      const point = compactPoint(facility);

      const width =
        facility.type === "plant"
          ? 12
          : facility.type === "tank"
            ? 9
            : facility.type === "garden"
              ? 12
              : 7;

      const height =
        facility.type === "plant"
          ? 9
          : facility.type === "tank"
            ? 7
            : facility.type === "garden"
              ? 9
              : 5;

      context.save();
      context.translate(point.x, point.y);
      context.rotate(-0.18);

      if (facility.type === "garden") {
        context.fillStyle = "rgba(65, 137, 86, 0.95)";
        context.strokeStyle = "rgba(38, 83, 52, 0.85)";
      } else if (facility.type === "plant") {
        context.fillStyle = "rgba(116, 83, 151, 0.96)";
        context.strokeStyle = "rgba(59, 38, 79, 0.9)";
      } else if (facility.type === "tank") {
        context.fillStyle = "rgba(142, 90, 185, 0.96)";
        context.strokeStyle = "rgba(65, 38, 89, 0.9)";
      } else {
        context.fillStyle = "rgba(191, 127, 73, 0.96)";
        context.strokeStyle = "rgba(71, 70, 56, 0.9)";
      }

      context.lineWidth = 0.8;
      context.fillRect(-width / 2, -height / 2, width, height);
      context.strokeRect(-width / 2, -height / 2, width, height);
      context.restore();
    }

    if (town.square) {
      const square = compactPoint(town.square);

      context.fillStyle = "rgba(232, 207, 151, 0.96)";
      context.strokeStyle = "rgba(65, 71, 59, 0.85)";
      context.lineWidth = 1;

      context.beginPath();
      context.arc(square.x, square.y, 4.5, 0, Math.PI * 2);
      context.fill();
      context.stroke();
    }

    context.font = "bold 14px Georgia, serif";
    context.textAlign = "center";
    context.textBaseline = "alphabetic";
    context.lineWidth = 4;
    context.strokeStyle = "rgba(250, 244, 225, 0.96)";
    context.strokeText(town.name, town.x, town.y - 52);

    context.fillStyle = "#243d38";
    context.fillText(town.name, town.x, town.y - 52);

    context.restore();
  }

  return {
    drawTownOverview,
  };
}