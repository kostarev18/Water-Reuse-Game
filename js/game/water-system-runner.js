//js/game/water-system-runner.js

function createWaterSystemRunner(dependencies) {
  const {
    getWaterTown,
    getTownZoomed,
    getPlayerPipes,
    waterSystemValidator,
    rules,
    setPipeStartFacility,
    setSystemReport,
    setRunPulseUntil,
    redrawFrame,
    setStats,
  } = dependencies;

  function runWaterSystem() {
    if (!getWaterTown() || !getTownZoomed()) {
      setStats(
        "Generate a town and zoom into it before running the system.",
      );
      return;
    }

    setPipeStartFacility(null);

    const report = waterSystemValidator.validateWaterSystem(
      getWaterTown(),
      getPlayerPipes(),
      rules,
    );

    setSystemReport(report);
    setRunPulseUntil(performance.now() + 1500);

    const headline = `System score: ${report.score}/${report.maxScore}.`;

    if (!report.warnings.length && !report.missing.length) {
      setStats(`${headline} Excellent—your reuse loop is working.`);
    } else if (report.warnings.length) {
      setStats(`${headline} Fix the highlighted unsafe or wasteful route.`);
    } else {
      setStats(`${headline} The highlighted connections are still missing.`);
    }

    redrawFrame();
  }

  return {
    runWaterSystem,
  };
}