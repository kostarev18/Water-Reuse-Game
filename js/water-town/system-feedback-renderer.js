function createSystemFeedbackRenderer(dependencies) {
  const {
    getCanvas,
    getWaterTown,
    getRules,
    getFacilityHitRadius,
  } = dependencies;

  function drawSystemFeedback(context, report) {
    const waterTown = getWaterTown();

    if (!report || !waterTown) return;

    const rules = getRules();

    const plant =
      waterTown.facilities.find(
        (facility) => facility.type === rules.treatmentPlant,
      ) || null;

    const reuseTank =
      waterTown.facilities.find(
        (facility) => facility.type === rules.reuseTank,
      ) || null;

    context.save();

    for (const facility of waterTown.facilities) {
      let color = null;

      if (report.treatedHouseIds.has(facility.id)) {
        color = "#6c9d54";
      }

      if (report.healthyGardenIds.has(facility.id)) {
        color = "#71b96b";
      }

      if (facility.id === plant?.id && report.treatedHouseIds.size) {
        color = "#5d8f8a";
      }

      if (facility.id === reuseTank?.id && report.storedReuse) {
        color = "#9b59d0";
      }

      if (!color) continue;

      context.strokeStyle = color;
      context.lineWidth = 2.5;
      context.globalAlpha = 0.8;
      context.beginPath();
      context.arc(
        facility.x,
        facility.y,
        getFacilityHitRadius(facility) + 6,
        0,
        Math.PI * 2,
      );
      context.stroke();
    }

    const canvas = getCanvas();
    const reportX = 18;
    const reportY = 18;
    const panelWidth = Math.min(315, Math.max(230, canvas.width * 0.28));
    const panelHeight = 106;

    context.globalAlpha = 0.94;
    context.fillStyle = "#fffaf0";
    context.strokeStyle = "rgba(67, 94, 91, 0.35)";
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(reportX, reportY, panelWidth, panelHeight, 10);
    context.fill();
    context.stroke();

    context.globalAlpha = 1;
    context.fillStyle = "#294f4c";
    context.font = "700 14px system-ui, sans-serif";
    context.fillText(
      `System score: ${report.score}/${report.maxScore}`,
      reportX + 14,
      reportY + 24,
    );

    const status =
      !report.warnings.length && !report.missing.length
        ? "✓ Reuse loop working"
        : report.warnings.length
          ? "⚠ Fix highlighted routes"
          : "• Finish highlighted routes";

    context.fillStyle =
      !report.warnings.length && !report.missing.length
        ? "#34734d"
        : report.warnings.length
          ? "#a64a3b"
          : "#826b2d";

    context.font = "600 12px system-ui, sans-serif";
    context.fillText(status, reportX + 14, reportY + 46);

    const learningPrompt = report.healthyGardenIds.size
      ? "Why is reclaimed water suitable for gardens?"
      : "Treat wastewater before reusing it.";

    context.fillStyle = "#56615a";
    context.font = "12px system-ui, sans-serif";

    wrapCanvasText(
      context,
      learningPrompt,
      reportX + 14,
      reportY + 70,
      panelWidth - 28,
      16,
    );

    context.restore();
  }

  return {
    drawSystemFeedback,
  };
}