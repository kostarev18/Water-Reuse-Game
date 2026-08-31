//js/water-town/pipes.js

function createPlayerPipeTools() {
  function hasPlayerPipe(playerPipes, fromId, toId, type) {
    return playerPipes.some(
      (pipe) =>
        pipe.type === type &&
        pipe.fromId === fromId &&
        pipe.toId === toId,
    );
  }

  function getFacilityRadius(facility) {
    const radiusByType = {
      house: 15,
      plant: 23,
      tank: 19,
      garden: 21,
      toilet: 16,
      pool: 22,
      laundry: 18,
      environment: 14,
      river: 16,
    };

    return radiusByType[facility.type] ?? 16;
  }

  /*
    Store only direct endpoint geometry. The renderer may draw a subtle
    visual curve, but the actual pipe remains a simple source → destination
    connection for interaction and validation.
  */
  function makePlayerPipePath(from, to) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy);

    if (length < 0.001) {
      return [
        { x: from.x, y: from.y },
        { x: to.x, y: to.y },
      ];
    }

    const ux = dx / length;
    const uy = dy / length;

    const fromRadius = getFacilityRadius(from);
    const toRadius = getFacilityRadius(to);

    /*
      Keep the stored endpoints outside the facility artwork. On short
      routes, cap the inset so the visible pipe does not disappear.
    */
    const maximumInset = Math.max(0, length * 0.26);

    const startInset = Math.min(
      fromRadius + 4,
      maximumInset,
    );

    const endInset = Math.min(
      toRadius + 4,
      maximumInset,
    );

    return [
      {
        x: from.x + ux * startInset,
        y: from.y + uy * startInset,
      },
      {
        x: to.x - ux * endInset,
        y: to.y - uy * endInset,
      },
    ];
  }

  function addPlayerPipe(playerPipes, from, to, type) {
    if (!from || !to || from.id === to.id) {
      return false;
    }

    /*
      Keep experimentation open. A player may create any connection; the
      validator evaluates whether that connection is correct or unsafe.
      Only prevent an exact duplicate pipe.
    */
    if (hasPlayerPipe(playerPipes, from.id, to.id, type)) {
      return false;
    }

    playerPipes.push({
      id: `${type}-${from.id}-${to.id}`,
      type,
      fromId: from.id,
      toId: to.id,
      points: makePlayerPipePath(from, to),
    });

    return true;
  }

  return {
    addPlayerPipe,
  };
}