function createWaterSystemValidator() {
  function facilitiesOfType(waterTown, type) {
    return waterTown?.facilities?.filter(
      (facility) => facility.type === type,
    ) || [];
  }

  function firstFacilityOfType(waterTown, type) {
    return facilitiesOfType(waterTown, type)[0] || null;
  }

  function pipeExists(playerPipes, fromId, toId, type) {
    return playerPipes.some(
      (pipe) =>
        pipe.fromId === fromId &&
        pipe.toId === toId &&
        pipe.type === type,
    );
  }

  function validateWaterSystem(waterTown, playerPipes, rules) {
    const houses = facilitiesOfType(waterTown, rules.house);
    const toilets = facilitiesOfType(waterTown, rules.toilet);
    const laundries = facilitiesOfType(waterTown, rules.laundry);
    const gardens = facilitiesOfType(waterTown, rules.garden);
    const pools = facilitiesOfType(waterTown, rules.pool);

    const wastewaterSources = [
      ...houses,
      ...toilets,
      ...laundries,
    ];

    const reuseDestinations = [
      ...gardens,
      ...pools,
    ];

    const plant = firstFacilityOfType(waterTown, rules.treatmentPlant);
    const reuseTank = firstFacilityOfType(waterTown, rules.reuseTank);

    const report = {
      score: 0,
      maxScore:
        wastewaterSources.length * 2 +
        reuseDestinations.length * 2 +
        2,
      successes: [],
      warnings: [],
      missing: [],
      correctPipeIds: new Set(),
      warningPipeIds: new Set(),
      healthyRiver: true,
      healthyGardenIds: new Set(),
      treatedHouseIds: new Set(),
      storedReuse: false,
      dischargedSafely: false,
    };

    if (!plant || !reuseTank) {
      report.warnings.push(
        "Town setup is missing a treatment plant or reuse tank.",
      );
      report.healthyRiver = false;
      return report;
    }

    for (const source of wastewaterSources) {
      const correctPipe = playerPipes.find(
        (pipe) =>
          pipe.fromId === source.id &&
          pipe.toId === plant.id &&
          pipe.type === "blackwater",
      );

      if (correctPipe) {
        report.score += 2;
        report.correctPipeIds.add(correctPipe.id);
        report.treatedHouseIds.add(source.id);
      } else {
        report.missing.push(
          `${source.label} still needs a brown wastewater pipe to the treatment plant.`,
        );
      }
    }

    if (
      wastewaterSources.length &&
      report.treatedHouseIds.size === wastewaterSources.length
    ) {
      report.successes.push(
        "All wastewater sources reach the treatment plant.",
      );
    }

    const plantToTank = playerPipes.find(
      (pipe) =>
        pipe.fromId === plant.id &&
        pipe.toId === reuseTank.id &&
        pipe.type === "recycled",
    );

    if (plantToTank) {
      report.score += 2;
      report.correctPipeIds.add(plantToTank.id);
      report.storedReuse = true;
      report.successes.push("Treated water is being stored for reuse.");
    } else {
      report.missing.push(
        "Connect the treatment plant to the reuse tank with a violet reclaimed-water pipe.",
      );
    }

    for (const destination of reuseDestinations) {
      const correctPipe = playerPipes.find(
        (pipe) =>
          pipe.fromId === reuseTank.id &&
          pipe.toId === destination.id &&
          pipe.type === "recycled",
      );

      if (correctPipe && plantToTank) {
        report.score += 2;
        report.correctPipeIds.add(correctPipe.id);
        report.healthyGardenIds.add(destination.id);
      } else if (!correctPipe) {
        report.missing.push(
          `${destination.label} needs violet reclaimed water from the reuse tank.`,
        );
      }
    }

    if (
      reuseDestinations.length &&
      report.healthyGardenIds.size === reuseDestinations.length
    ) {
      report.successes.push(
        "Gardens and pools receive reclaimed water instead of drinking water.",
      );
    }

    for (const pipe of playerPipes) {
      const from = waterTown.facilities.find(
        (facility) => facility.id === pipe.fromId,
      );

      const to = waterTown.facilities.find(
        (facility) => facility.id === pipe.toId,
      );

      if (!from || !to) continue;

      const isWastewaterSource =
        from.type === rules.house ||
        from.type === rules.toilet ||
        from.type === rules.laundry;

      const isReuseDestination =
        to.type === rules.garden ||
        to.type === rules.pool;

      const sendsRawWasteToNature =
        pipe.type === "blackwater" &&
        isWastewaterSource &&
        (isReuseDestination || to.type === rules.river);

      const usesPotableWaterForReuse =
        pipe.type === "potable" && isReuseDestination;

      const reclaimsBeforeTreatment =
        pipe.type === "recycled" && isWastewaterSource;

      if (sendsRawWasteToNature) {
        report.warningPipeIds.add(pipe.id);
        report.healthyRiver = false;
        report.warnings.push(
          `Unsafe route: brown wastewater must go from ${from.label} to the treatment plant, not to ${to.label}.`,
        );
      }

      if (usesPotableWaterForReuse) {
        report.warningPipeIds.add(pipe.id);
        report.warnings.push(
          `Water-saving issue: ${to.label} is using drinking water. Use reclaimed water from the reuse tank instead.`,
        );
      }

      if (reclaimsBeforeTreatment) {
        report.warningPipeIds.add(pipe.id);
        report.warnings.push(
          `Unsafe route: water cannot be reclaimed directly from ${from.label}; it must be treated first.`,
        );
      }
    }

    report.missing = report.missing.slice(0, 3);
    report.warnings = [...new Set(report.warnings)].slice(0, 3);

    if (!report.warnings.length && !report.missing.length) {
      report.successes.push(
        "Excellent system design: wastewater is treated and water is reused where it makes sense.",
      );
    }

    return report;
  }

  return {
    validateWaterSystem,
  };
}