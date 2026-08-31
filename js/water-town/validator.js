//js/water-town/validator.js

function createWaterSystemValidator() {
  function facilitiesOfType(waterTown, type) {
    return (
      waterTown?.facilities?.filter(
        (facility) => facility.type === type,
      ) || []
    );
  }

  function firstFacilityOfType(waterTown, type) {
    return facilitiesOfType(waterTown, type)[0] || null;
  }

  function findFacilityById(waterTown, id) {
    return (
      waterTown?.facilities?.find(
        (facility) => facility.id === id,
      ) || null
    );
  }

  function findPipe(playerPipes, fromId, toId, type) {
    return playerPipes.find(
      (pipe) =>
        pipe.fromId === fromId &&
        pipe.toId === toId &&
        pipe.type === type,
    );
  }

  function addWarning(report, pipe, message) {
    if (pipe?.id) {
      report.warningPipeIds.add(pipe.id);
    }

    report.warnings.push(message);
  }

  function validateWaterSystem(waterTown, playerPipes, rules) {
    const pipes = Array.isArray(playerPipes) ? playerPipes : [];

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
    const environmentOutlet = firstFacilityOfType(
      waterTown,
      rules.environment ?? "environment",
    );

    const report = {
      score: 0,
      maxScore:
        wastewaterSources.length * 2 +
        reuseDestinations.length * 2 +
        4,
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

    if (!waterTown?.facilities?.length) {
      report.warnings.push("Generate a Water Town before running the system.");
      report.healthyRiver = false;
      return report;
    }

    if (!plant || !reuseTank) {
      report.warnings.push(
        "Town setup is missing a treatment plant or reuse tank.",
      );
      report.healthyRiver = false;
      return report;
    }
     if (!environmentOutlet) {
      report.warnings.push(
        "Town setup is missing a safe environment outlet.",
      );
      report.healthyRiver = false;
      return report;
    }

    for (const source of wastewaterSources) {
      const correctPipe = findPipe(
        pipes,
        source.id,
        plant.id,
        "blackwater",
      );

      if (correctPipe) {
        report.score += 2;
        report.correctPipeIds.add(correctPipe.id);
        report.treatedHouseIds.add(source.id);
        continue;
      }

      const wrongDirection = findPipe(
        pipes,
        plant.id,
        source.id,
        "blackwater",
      );

      const wrongType = pipes.find(
        (pipe) =>
          pipe.fromId === source.id &&
          pipe.toId === plant.id &&
          pipe.type !== "blackwater",
      );

      if (wrongDirection) {
        addWarning(
          report,
          wrongDirection,
          `Reverse wastewater route: ${source.label} must send brown wastewater to the treatment plant.`,
        );
      } else if (wrongType) {
        addWarning(
          report,
          wrongType,
          `Wrong pipe type: connect ${source.label} to the treatment plant with a brown wastewater pipe.`,
        );
      } else {
        report.missing.push(
          `${source.label} needs a brown wastewater pipe to the treatment plant.`,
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

    const plantToTank = findPipe(
      pipes,
      plant.id,
      reuseTank.id,
      "recycled",
    );

    if (plantToTank) {
      report.score += 2;
      report.correctPipeIds.add(plantToTank.id);
      report.storedReuse = true;
      report.successes.push("Treated water is being stored for reuse.");
    } else {
      const reversedPlantToTank = findPipe(
        pipes,
        reuseTank.id,
        plant.id,
        "recycled",
      );

      const wrongTypePlantToTank = pipes.find(
        (pipe) =>
          pipe.fromId === plant.id &&
          pipe.toId === reuseTank.id &&
          pipe.type !== "recycled",
      );

      if (reversedPlantToTank) {
        addWarning(
          report,
          reversedPlantToTank,
          "Reverse reclaimed-water route: the treatment plant must send violet water to the reuse tank.",
        );
      } else if (wrongTypePlantToTank) {
        addWarning(
          report,
          wrongTypePlantToTank,
          "Wrong pipe type: connect the treatment plant to the reuse tank with a violet reclaimed-water pipe.",
        );
      } else {
        report.missing.push(
          "Connect the treatment plant to the reuse tank with a violet reclaimed-water pipe.",
        );
      }
    }
    const plantToEnvironment = environmentOutlet
      ? findPipe(
          pipes,
          plant.id,
          environmentOutlet.id,
          "treated",
        )
      : null;

    if (plantToEnvironment) {
      report.score += 2;
      report.correctPipeIds.add(plantToEnvironment.id);
      report.dischargedSafely = true;
      report.successes.push(
        "Treated surplus water is safely discharged through the outlet.",
      );
    } else if (environmentOutlet) {
      const reversedPlantToEnvironment = findPipe(
        pipes,
        environmentOutlet.id,
        plant.id,
        "treated",
      );

      const wrongTypePlantToEnvironment = pipes.find(
        (pipe) =>
          pipe.fromId === plant.id &&
          pipe.toId === environmentOutlet.id &&
          pipe.type !== "treated",
      );

      if (reversedPlantToEnvironment) {
        addWarning(
          report,
          reversedPlantToEnvironment,
          "Reverse safe-outlet route: treated water must flow from the treatment plant to the outlet.",
        );
      } else if (wrongTypePlantToEnvironment) {
        addWarning(
          report,
          wrongTypePlantToEnvironment,
          "Wrong pipe type: connect the treatment plant to the outlet with a treated-water pipe.",
        );
      } else {
        report.missing.push(
          "Connect the treatment plant to the safe outlet with a treated-water pipe.",
        );
      }
    }

    for (const destination of reuseDestinations) {
      const correctPipe = findPipe(
        pipes,
        reuseTank.id,
        destination.id,
        "recycled",
      );

      if (correctPipe && plantToTank) {
        report.score += 2;
        report.correctPipeIds.add(correctPipe.id);
        report.healthyGardenIds.add(destination.id);
        continue;
      }

      const reversedPipe = findPipe(
        pipes,
        destination.id,
        reuseTank.id,
        "recycled",
      );

      const wrongType = pipes.find(
        (pipe) =>
          pipe.fromId === reuseTank.id &&
          pipe.toId === destination.id &&
          pipe.type !== "recycled",
      );

      if (reversedPipe) {
        addWarning(
          report,
          reversedPipe,
          `Reverse reclaimed-water route: the reuse tank must supply ${destination.label}.`,
        );
      } else if (wrongType) {
        addWarning(
          report,
          wrongType,
          `Wrong pipe type: ${destination.label} needs violet reclaimed water from the reuse tank.`,
        );
      } else if (!correctPipe) {
        report.missing.push(
          `${destination.label} needs violet reclaimed water from the reuse tank.`,
        );
      } else if (!plantToTank) {
        report.missing.push(
          `${destination.label} is connected to the reuse tank, but the tank still needs treated water from the plant.`,
        );
      }
    }

    for (const pipe of pipes) {
      const from = findFacilityById(waterTown, pipe.fromId);
      const to = findFacilityById(waterTown, pipe.toId);

      if (!from || !to) continue;

      const isWastewaterSource =
        from.type === rules.house ||
        from.type === rules.toilet ||
        from.type === rules.laundry;

      const isReuseDestination =
        to.type === rules.garden ||
        to.type === rules.pool;

      const isCorrectPipe = report.correctPipeIds.has(pipe.id);
      const isKnownWarning = report.warningPipeIds.has(pipe.id);

      if (isCorrectPipe || isKnownWarning) continue;

      if (pipe.type === "blackwater") {
        report.healthyRiver = false;

        addWarning(
          report,
          pipe,
          `Unsafe wastewater route: brown wastewater from ${from.label} must go to the treatment plant.`,
        );

        continue;
      }

      if (pipe.type === "recycled") {
        addWarning(
          report,
          pipe,
          `Invalid reclaimed-water route: violet water must flow from the treatment plant to the reuse tank, then from the reuse tank to a garden or pool.`,
        );

        continue;
      }

      if (pipe.type === "treated") {
        const isValidTreatedDischarge =
          environmentOutlet &&
          from.id === plant.id &&
          to.id === environmentOutlet.id;

        if (!isValidTreatedDischarge) {
          addWarning(
            report,
            pipe,
            "Invalid treated-water route: treated surplus water must flow from the treatment plant to the safe outlet.",
          );
        }
      }

      if (
        isWastewaterSource &&
        isReuseDestination &&
        pipe.type !== "blackwater"
      ) {
        addWarning(
          report,
          pipe,
          `Unsafe route: ${from.label} cannot supply ${to.label} before wastewater treatment.`,
        );
      }
    }

    report.missing = [...new Set(report.missing)].slice(0, 4);
    report.warnings = [...new Set(report.warnings)].slice(0, 4);

    if (!report.warnings.length && !report.missing.length) {
      report.successes.push(
        "Excellent system design: wastewater is treated, stored, and reused safely.",
      );
    }

    return report;
  }

  return {
    validateWaterSystem,
  };
}