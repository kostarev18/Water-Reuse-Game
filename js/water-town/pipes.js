function createPlayerPipeTools() {
  function hasPlayerPipe(playerPipes, fromId, toId, type) {
    return playerPipes.some(
      (pipe) =>
        pipe.type === type &&
        pipe.fromId === fromId &&
        pipe.toId === toId,
    );
  }

  function makePlayerPipePath(from, to, type) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy) || 1;

    const normalX = -dy / length;
    const normalY = dx / length;

    const typeOffset = {
      blackwater: -7,
      recycled: 0,
      treated: 7,
    }[type] ?? 0;

    const bend = Math.min(16, length * 0.14) + typeOffset;

    return [
      {
        x: from.x + (dx / length) * 12,
        y: from.y + (dy / length) * 12,
      },
      {
        x: (from.x + to.x) * 0.5 + normalX * bend,
        y: (from.y + to.y) * 0.5 + normalY * bend,
      },
      {
        x: to.x - (dx / length) * 13,
        y: to.y - (dy / length) * 13,
      },
    ];
  }

  function addPlayerPipe(playerPipes, from, to, type) {
    if (!from || !to || from.id === to.id) {
      return false;
    }

    if (hasPlayerPipe(playerPipes, from.id, to.id, type)) {
      return false;
    }

    playerPipes.push({
      id: `${type}-${from.id}-${to.id}`,
      type,
      fromId: from.id,
      toId: to.id,
      points: makePlayerPipePath(from, to, type),
    });

    return true;
  }

  return {
    addPlayerPipe,
  };
}