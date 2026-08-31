//js/water-town/road-planner.js

function createTownRoadPlanner() {
  function makeTownRoads(center, facilities, random) {
    const square = {
      id: "square",
      x: center.x,
      y: center.y,
    };

    const priority = {
      plant: 0,
      tank: 1,
      garden: 2,
      house: 3,
    };

    const nodes = facilities
      .map((facility, index) => ({
        ...facility,
        id: `facility-${index}`,
        priority: priority[facility.type] ?? 9,
      }))
      .sort((a, b) => a.priority - b.priority);

    const roads = [];
    const connected = [square];
    const remaining = [...nodes];

    function makeSoftRoad(from, to, kind) {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const length = Math.hypot(dx, dy) || 1;

      const normalX = -dy / length;
      const normalY = dx / length;

      const bend =
        (random() - 0.5) * Math.min(16, length * 0.14);

      return {
        kind,
        fromId: from.id,
        toId: to.id,
        points: [
          {
            x: from.x + (dx / length) * 8,
            y: from.y + (dy / length) * 8,
          },
          {
            x: (from.x + to.x) * 0.5 + normalX * bend,
            y: (from.y + to.y) * 0.5 + normalY * bend,
          },
          {
            x: to.x - (dx / length) * 10,
            y: to.y - (dy / length) * 10,
          },
        ],
      };
    }

    while (remaining.length) {
      let chosenIndex = 0;
      let chosenParent = connected[0];
      let chosenDistance = Infinity;

      for (let index = 0; index < remaining.length; index++) {
        const candidate = remaining[index];

        for (const parent of connected) {
          const distance = Math.hypot(
            candidate.x - parent.x,
            candidate.y - parent.y,
          );

          if (distance < chosenDistance) {
            chosenIndex = index;
            chosenParent = parent;
            chosenDistance = distance;
          }
        }
      }

      const child = remaining.splice(chosenIndex, 1)[0];

      const kind =
        child.type === "plant"
          ? "main"
          : child.type === "tank" || child.type === "garden"
            ? "service"
            : "lane";

      roads.push(makeSoftRoad(chosenParent, child, kind));
      connected.push(child);
    }

    const entryAngle = -0.35 + (random() - 0.5) * 0.24;
    const entryLength = 115;

    const entry = {
      id: "entry",
      x: square.x - Math.cos(entryAngle) * entryLength,
      y: square.y - Math.sin(entryAngle) * entryLength,
    };

    roads.unshift(makeSoftRoad(entry, square, "main"));

    return {
      roads,
      square,
    };
  }

  return {
    makeTownRoads,
  };
}