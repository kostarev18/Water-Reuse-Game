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

  canvas.addEventListener("wheel", (event) => {
    if (!getBaseMap()) return;

    event.preventDefault();

    const cameraTarget = getCameraTarget();
    const rect = canvas.getBoundingClientRect();
    const screenX =
      ((event.clientX - rect.left) * canvas.width) / rect.width;
    const screenY =
      ((event.clientY - rect.top) * canvas.height) / rect.height;

    const worldX = (screenX - cameraTarget.x) / cameraTarget.scale;
    const worldY = (screenY - cameraTarget.y) / cameraTarget.scale;

    const delta = clamp(event.deltaY, -80, 80);
    const zoomFactor = Math.exp(-delta * 0.0022);
    const nextScale = clamp(cameraTarget.scale * zoomFactor, 1, 3.6);

    cameraTarget.scale = nextScale;
    cameraTarget.x = screenX - worldX * nextScale;
    cameraTarget.y = screenY - worldY * nextScale;

    mapCameraHelpers.clampCameraTarget();
    setTownZoomed(nextScale > 2.1);
    redrawFrame();
  }, { passive: false });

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
      dragStart.cameraX + (event.clientX - dragStart.x) * multiplierX;
    cameraTarget.y =
      dragStart.cameraY + (event.clientY - dragStart.y) * multiplierY;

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

    if (getActivePipeTool() === "erase") {
      const before = getPlayerPipes().length;

      setPlayerPipes(
        getPlayerPipes().filter(
          (pipe) =>
            pipe.fromId !== facility.id && pipe.toId !== facility.id,
        ),
      );

      setSystemReport(null);
      setPipeStartFacility(null);

      setStats(
        before === getPlayerPipes().length
          ? `No student pipe is connected to ${facility.label}.`
          : `Removed pipe connections at ${facility.label}.`,
      );

      redrawFrame();
      return;
    }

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