//js/game/water-town-lifecycle.js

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
    getWidth,
    getHeight,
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

  function findNearestEnvironmentOutlet(center) {
    const terrainFields = getTerrainFields();

    if (!terrainFields?.landField || !terrainFields?.lakeField) {
      return null;
    }

    const width = getWidth();
    const height = getHeight();

    const fieldWidth = Math.ceil(width / 3);
    const fieldHeight = Math.ceil(height / 3);

    let nearest = null;
    let bestDistance = Infinity;

    // A coarse search is enough because the target is only a clickable
    // environmental outlet, not a building placement coordinate.
    const step = 8;
    const minimumDistance = 95;

    for (let y = 8; y < height - 8; y += step) {
      for (let x = 8; x < width - 8; x += step) {
        const distance = Math.hypot(
          x - center.x,
          y - center.y,
        );

        if (distance < minimumDistance || distance >= bestDistance) {
          continue;
        }

        const landValue = sampleField(
          terrainFields.landField,
          x,
          y,
          width,
          height,
          fieldWidth,
          fieldHeight,
        );

        // Find definite visible water rather than a blurred coast edge.
        if (landValue > -0.2) {
          continue;
        }

        const lakeValue = sampleField(
          terrainFields.lakeField,
          x,
          y,
          width,
          height,
          fieldWidth,
          fieldHeight,
        );

        const environmentType =
          lakeValue > 0.2 ? "lake" : "water";

        nearest = {
          id: `${environmentType}-outlet`,
          type: "environment",
          environmentType,
          label:
            environmentType === "lake"
              ? "Lake outlet"
              : "Water outlet",
          x,
          y,
          isEnvironmentOutlet: true,
        };

        bestDistance = distance;
      }
    }

    return nearest;
  }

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

    const sizeConfig = {
      small: {
        houses: 3,
        gardens: 1,
        includeToilet: false,
        includeLaundry: false,
        includePool: false,
      },
      medium: {
        houses: 5,
        gardens: 2,
        includeToilet: true,
        includeLaundry: true,
        includePool: true,
      },
    };

    const config = sizeConfig[townSize] ?? sizeConfig.small;

    const random = rng(Number(getSeed()) + 45191);
    const facilities = [];

    function addFacility(type, label, options, required = false) {
      const position = getTownPlacementTools().findClearTownPosition(
        center,
        facilities,
        options,
      );

      if (!position) {
        return !required;
      }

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

      return true;
    }

    function failTownGeneration(message) {
      setWaterTown(null);
      setStats(message);
      redrawFrame();
    }

    const placedPlant = addFacility(
      "plant",
      "Water treatment",
      {
        minRadius: 48,
        maxRadius: 100,
        minDistance: 48,
        tries: 260,
      },
      true,
    );

    const placedTank = addFacility(
      "tank",
      "Reuse tank",
      {
        minRadius: 48,
        maxRadius: 110,
        minDistance: 46,
        tries: 260,
      },
      true,
    );

    if (!placedPlant || !placedTank) {
      failTownGeneration(
        "No safe space was found for required water infrastructure. Generate a new town or choose another map seed.",
      );
      return;
    }

    const placedGarden = addFacility(
      "garden",
      "Reuse garden",
      {
        minRadius: 64,
        maxRadius: 120,
        minDistance: 48,
        tries: 240,
      },
      true,
    );

    if (!placedGarden) {
      failTownGeneration(
        "No safe space was found for the required reuse garden. Generate a new town or choose another map seed.",
      );
      return;
    }

    for (let index = 0; index < config.houses; index += 1) {
      addFacility("house", `Home ${index + 1}`, {
        minRadius: 34,
        maxRadius: 110,
        minDistance: 36,
        tries: 240,
      });
    }

    for (let index = 1; index < config.gardens; index += 1) {
      addFacility("garden", `Reuse garden ${index + 1}`, {
        minRadius: 70,
        maxRadius: 132,
        minDistance: 46,
        tries: 240,
      });
    }

    if (config.includeToilet) {
      addFacility("toilet", "Public toilet", {
        minRadius: 28,
        maxRadius: 90,
        minDistance: 30,
        tries: 220,
      });
    }

    if (config.includeLaundry) {
      addFacility("laundry", "Laundry", {
        minRadius: 30,
        maxRadius: 94,
        minDistance: 32,
        tries: 220,
      });
    }

    if (config.includePool) {
      addFacility("pool", "Community pool", {
        minRadius: 48,
        maxRadius: 124,
        minDistance: 40,
        tries: 220,
      });
    }

    const environmentOutlet = findNearestEnvironmentOutlet(center);

    if (!environmentOutlet) {
      failTownGeneration(
        "No safe environment outlet was found near this town. Generate a new town or choose another map seed.",
      );
      return;
    }

    facilities.push(environmentOutlet);

    // The environment target is selectable for pipes but never gets a road.
    const roadFacilities = facilities.filter(
      (facility) => !facility.isEnvironmentOutlet,
    );

    const townPlan = getTownRoadPlanner().makeTownRoads(
      center,
      roadFacilities,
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
  "Water Town generated. Build a reuse loop, then connect treated surplus water to the environment outlet.",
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