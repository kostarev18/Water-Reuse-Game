//js/ui/map-interactions.js

function setupMapInteractions(dependencies) {
  const {
    canvas,
    getBaseMap,
    getCameraTarget,
    getTownZoomed,
    setTownZoomed,
    mapCameraHelpers,
    facilityGeometryTools,
    getWaterTown,
    getIsDraggingMap,
    setIsDraggingMap,
    dragStart,
    getHoveredFacility,
    setHoveredFacility,
    setSelectedFacility,
    getActivePipeTool,
    getPipeStartFacility,
    setPipeStartFacility,
    getPlayerPipes,
    setPlayerPipes,
    setSystemReport,
    playerPipeTools,
    setStats,
    redrawFrame,
  } = dependencies;

  function distanceToSegment(point, start, end) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy || 1;

    const t = clamp(
      ((point.x - start.x) * dx + (point.y - start.y) * dy) /
        lengthSquared,
      0,
      1,
    );

    const nearestX = start.x + dx * t;
    const nearestY = start.y + dy * t;

    return Math.hypot(
      point.x - nearestX,
      point.y - nearestY,
    );
  }

  function findPipeAtWorldPoint(worldPoint) {
    const pipes = getPlayerPipes();

    // World-coordinate distance. The pipe itself has a wide visual casing,
    // so this is deliberately slightly wider than its colored center line.
    const hitDistance = 10;

    let closestPipe = null;
    let closestDistance = Infinity;

    for (const pipe of pipes) {
      if (!pipe.points || pipe.points.length < 2) continue;

      for (let index = 1; index < pipe.points.length; index += 1) {
        const start = pipe.points[index - 1];
        const end = pipe.points[index];

        const distance = distanceToSegment(
          worldPoint,
          start,
          end,
        );

        if (distance <= hitDistance && distance < closestDistance) {
          closestPipe = pipe;
          closestDistance = distance;
        }
      }
    }

    return closestPipe;
  }

  canvas.addEventListener(
    "wheel",
    (event) => {
      if (!getBaseMap()) return;

      event.preventDefault();

      const cameraTarget = getCameraTarget();
      const rect = canvas.getBoundingClientRect();

      const screenX =
        ((event.clientX - rect.left) * canvas.width) / rect.width;

      const screenY =
        ((event.clientY - rect.top) * canvas.height) / rect.height;

      const worldX =
        (screenX - cameraTarget.x) / cameraTarget.scale;

      const worldY =
        (screenY - cameraTarget.y) / cameraTarget.scale;

      const delta = clamp(event.deltaY, -80, 80);
      const zoomFactor = Math.exp(-delta * 0.0022);

      const nextScale = clamp(
        cameraTarget.scale * zoomFactor,
        1,
        3.6,
      );

      cameraTarget.scale = nextScale;
      cameraTarget.x = screenX - worldX * nextScale;
      cameraTarget.y = screenY - worldY * nextScale;

      mapCameraHelpers.clampCameraTarget();

      setTownZoomed(nextScale > 2.1);
      redrawFrame();
    },
    { passive: false },
  );

  canvas.addEventListener("pointerdown", (event) => {
    const cameraTarget = getCameraTarget();

    if (!getBaseMap() || cameraTarget.scale <= 1.01) return;

    setIsDraggingMap(true);

    dragStart.x = event.clientX;
    dragStart.y = event.clientY;
    dragStart.cameraX = cameraTarget.x;
    dragStart.cameraY = cameraTarget.y;

    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = "grabbing";

    event.preventDefault();
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!getIsDraggingMap()) return;

    const cameraTarget = getCameraTarget();
    const rect = canvas.getBoundingClientRect();

    const multiplierX = canvas.width / rect.width;
    const multiplierY = canvas.height / rect.height;

    cameraTarget.x =
      dragStart.cameraX +
      (event.clientX - dragStart.x) * multiplierX;

    cameraTarget.y =
      dragStart.cameraY +
      (event.clientY - dragStart.y) * multiplierY;

    mapCameraHelpers.clampCameraTarget();
    redrawFrame();
  });

  function stopMapDrag(event) {
    if (!getIsDraggingMap()) return;

    setIsDraggingMap(false);

    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }

    canvas.style.cursor =
      getCameraTarget().scale > 1.01 ? "grab" : "default";
  }

  canvas.addEventListener("pointerup", stopMapDrag);
  canvas.addEventListener("pointercancel", stopMapDrag);

  canvas.addEventListener("pointermove", (event) => {
    if (getIsDraggingMap() || !getTownZoomed()) return;

    const point = mapCameraHelpers.eventToWorldPosition(event);

    const nextHovered = facilityGeometryTools.findFacilityAt(
      getWaterTown(),
      getTownZoomed(),
      point.x,
      point.y,
    );

    if (nextHovered !== getHoveredFacility()) {
      setHoveredFacility(nextHovered);

      canvas.style.cursor = nextHovered ? "pointer" : "grab";

      redrawFrame();
    }
  });

  canvas.addEventListener("click", (event) => {
    if (!getTownZoomed() || getIsDraggingMap()) return;

    const point = mapCameraHelpers.eventToWorldPosition(event);

    // Erase is evaluated before facility selection.
    // This lets the player click the actual pipe in open map space.
    if (getActivePipeTool() === "erase") {
      const pipe = findPipeAtWorldPoint(point);

      if (!pipe) {
        setStats("Click directly on a pipe to remove that connection.");
        redrawFrame();
        return;
      }

      setPlayerPipes(
        getPlayerPipes().filter(
          (existingPipe) => existingPipe.id !== pipe.id,
        ),
      );

      setSystemReport(null);
      setPipeStartFacility(null);
      setSelectedFacility(null);

      setStats(`Removed one ${pipe.type} pipe connection.`);

      redrawFrame();
      return;
    }

    const facility = facilityGeometryTools.findFacilityAt(
      getWaterTown(),
      getTownZoomed(),
      point.x,
      point.y,
    );

    if (!facility) {
      setSelectedFacility(null);
      setPipeStartFacility(null);
      redrawFrame();
      return;
    }

    setSelectedFacility(facility);

    const pipeStartFacility = getPipeStartFacility();

    if (!pipeStartFacility) {
      setPipeStartFacility(facility);

      setStats(
        `${facility.label} selected. Now choose a destination for the ${getActivePipeTool()} pipe.`,
      );

      redrawFrame();
      return;
    }

    if (pipeStartFacility.id === facility.id) {
      setPipeStartFacility(null);
      setStats("Pipe connection cancelled.");
      redrawFrame();
      return;
    }

    const added = playerPipeTools.addPlayerPipe(
      getPlayerPipes(),
      pipeStartFacility,
      facility,
      getActivePipeTool(),
    );

    if (added) {
      setSystemReport(null);

      setStats(
        `${getActivePipeTool()} pipe created: ${pipeStartFacility.label} → ${facility.label}.`,
      );
    } else {
      setStats("That pipe already exists.");
    }

    setPipeStartFacility(null);
    redrawFrame();
  });

  canvas.addEventListener("pointerleave", () => {
    if (getHoveredFacility()) {
      setHoveredFacility(null);
      redrawFrame();
    }
  });
}