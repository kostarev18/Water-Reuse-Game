function createWaterTownLifecycle(dependencies) {
  const {
    getTerrainFields,
    getCellElevation,
    getLastTypes,
    getTownPlacementTools,
    getTownRoadPlanner,
    getSites,
    getSeed,
    getTownSize,
    getHouseIcons,
    getGardenIcons,
    setWaterTown,
    setTownZoomed,
    resetCamera,
    setPipeStartFacility,
    setPlayerPipes,
    setSystemReport,
    setRunPulseUntil,
    redrawFrame,
    setStats,
  } = dependencies;

  function generateWaterTown() {
    setTownZoomed(false);
    resetCamera();
    setPipeStartFacility(null);
    setPlayerPipes([]);
    setSystemReport(null);
    setRunPulseUntil(0);

    if (
      !getTerrainFields() ||
      !getCellElevation() ||
      !getLastTypes()
    ) {
      setStats(
        "Apply terrain and render the atlas before generating a water town.",
      );
      return;
    }

    const townCell = getTownPlacementTools().chooseWaterTownCell();

    if (townCell == null || townCell < 0) {
      setStats("No suitable settlement site was found.");
      return;
    }

    const center = {
      x: getSites()[townCell].cx,
      y: getSites()[townCell].cy,
    };

    const townSize = getTownSize();
    const houseCount = townSize === "medium" ? 5 : 3;
    const random = rng(Number(getSeed()) + 45191);
    const facilities = [];

    function addFacility(type, label, options) {
      const position = getTownPlacementTools().findClearTownPosition(
        center,
        facilities,
        options,
      );

      if (!position) return;

      facilities.push({
        id: `${type}-${facilities.length}`,
        type,
        label,
        x: position.x,
        y: position.y,
        iconIndex:
          type === "house"
            ? Math.floor(random() * getHouseIcons().length)
            : type === "garden"
              ? Math.floor(random() * getGardenIcons().length)
              : 0,
      });
    }

    addFacility("toilet", "Public toilet", {
      minRadius: 28,
      maxRadius: 70,
      minDistance: 30,
    });

    addFacility("pool", "Community pool", {
      minRadius: 48,
      maxRadius: 100,
      minDistance: 40,
    });

    addFacility("laundry", "Laundry", {
      minRadius: 30,
      maxRadius: 78,
      minDistance: 32,
    });

    for (let index = 0; index < houseCount; index += 1) {
      addFacility("house", "Home", {
        minRadius: 34,
        maxRadius: 88,
        minDistance: 38,
      });
    }

    addFacility("plant", "Water treatment", {
      minRadius: 80,
      maxRadius: 118,
      minDistance: 52,
    });

    addFacility("tank", "Reuse tank", {
      minRadius: 52,
      maxRadius: 95,
      minDistance: 48,
    });

    addFacility("garden", "Reuse garden", {
      minRadius: 72,
      maxRadius: 120,
      minDistance: 54,
    });

    const townPlan = getTownRoadPlanner().makeTownRoads(
      center,
      facilities,
      random,
    );

    setWaterTown({
      cellId: townCell,
      name: "Wasserstadt",
      x: center.x,
      y: center.y,
      roads: townPlan.roads,
      square: townPlan.square,
      facilities,
    });

    redrawFrame();
    setStats(
      `Water Town generated at cell ${townCell}. Click the facility icons to inspect them.`,
    );
  }

  function clearWaterTown() {
    setWaterTown(null);
    setPipeStartFacility(null);
    setPlayerPipes([]);
    setSystemReport(null);
    setRunPulseUntil(0);
    setTownZoomed(false);
    resetCamera();
    redrawFrame();
    setStats("Water Town cleared.");
  }

  return {
    generateWaterTown,
    clearWaterTown,
  };
}