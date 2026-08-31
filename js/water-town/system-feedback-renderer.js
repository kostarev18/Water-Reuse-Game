//js/water-town/system-feedback-renderer.js

function createSystemFeedbackRenderer(dependencies) {
  const {
    getCanvas,
    getWaterTown,
    getRules,
    getFacilityHitRadius,
  } = dependencies;

  function getStatus(report) {
    if (!report.warnings.length && !report.missing.length) {
      return {
        text: "✓ Reuse loop working",
        color: "#34734d",
      };
    }

    if (report.warnings.length) {
      return {
        text: "⚠ Fix highlighted routes",
        color: "#a64a3b",
      };
    }

    return {
      text: "• Finish highlighted routes",
      color: "#826b2d",
    };
  }

  function drawSuccessCheck(context, facility) {
    const radius = getFacilityHitRadius(facility);

    const x = facility.x + radius * 0.7;
    const y = facility.y - radius * 0.7;
    const markerRadius = 6.5;

    context.save();

    // Small parchment backing keeps the check clear above all terrain.
    context.fillStyle = "rgba(255, 250, 235, 0.96)";
    context.strokeStyle = "rgba(51, 102, 64, 0.74)";
    context.lineWidth = 1.1;

    context.beginPath();
    context.arc(x, y, markerRadius, 0, Math.PI * 2);
    context.fill();
    context.stroke();

    // Drawn checkmark is more consistent than an OS-dependent emoji.
    context.strokeStyle = "#3f8a58";
    context.lineWidth = 2.1;
    context.lineCap = "round";
    context.lineJoin = "round";

    context.beginPath();
    context.moveTo(x - 3, y);
    context.lineTo(x - 0.7, y + 2.6);
    context.lineTo(x + 3.8, y - 3.1);
    context.stroke();

    context.restore();
  }

  function drawFacilityFeedback(context, report) {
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

    for (const facility of waterTown.facilities) {
      const isTreatedSource =
        report.treatedHouseIds.has(facility.id);

      const isHealthyReuseDestination =
        report.healthyGardenIds.has(facility.id);

      const isWorkingPlant =
        facility.id === plant?.id &&
        report.treatedHouseIds.size > 0;

      const isWorkingTank =
        facility.id === reuseTank?.id &&
        report.storedReuse;

      const shouldShowCheck =
        isTreatedSource ||
        isHealthyReuseDestination ||
        isWorkingPlant ||
        isWorkingTank;

      if (!shouldShowCheck) continue;

      drawSuccessCheck(context, facility);
    }
  }

  function drawSystemFeedbackHud(context, report) {
    if (!report) return;

    const canvas = getCanvas();
    const margin = 16;

    const panelWidth = Math.min(
      340,
      Math.max(250, canvas.width * 0.3),
    );

    const lineHeight = 16;

    const detailLines = [
      ...report.warnings.slice(0, 2),
      ...report.missing.slice(0, 2),
    ];

    const panelHeight = Math.max(
      130,
      100 + detailLines.length * lineHeight,
    );

    const reportX = Math.max(
      margin,
      canvas.width - panelWidth - margin,
    );

    const reportY = Math.max(
      margin,
      canvas.height - panelHeight - margin,
    );

    const status = getStatus(report);

    context.save();

    context.globalAlpha = 0.95;
    context.fillStyle = "#fffaf0";
    context.strokeStyle = "rgba(67, 94, 91, 0.45)";
    context.lineWidth = 1;

    context.beginPath();
    context.roundRect(
      reportX,
      reportY,
      panelWidth,
      panelHeight,
      10,
    );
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

    context.fillStyle = status.color;
    context.font = "600 12px system-ui, sans-serif";

    context.fillText(
      status.text,
      reportX + 14,
      reportY + 46,
    );

    context.fillStyle = "#56615a";
    context.font = "11px system-ui, sans-serif";

    context.fillText(
      "Chevrons show water-flow direction.",
      reportX + 14,
      reportY + 66,
    );

    context.font = "12px system-ui, sans-serif";

    let y = reportY + 86;

    for (const message of detailLines) {
      y =
        wrapCanvasText(
          context,
          `• ${message}`,
          reportX + 14,
          y,
          panelWidth - 28,
          lineHeight,
        ) + 3;
    }

    if (!detailLines.length) {
      wrapCanvasText(
        context,
        "Wastewater is treated, stored, and reused safely.",
        reportX + 14,
        y,
        panelWidth - 28,
        lineHeight,
      );
    }

    context.restore();
  }

  return {
    drawFacilityFeedback,
    drawSystemFeedbackHud,
  };
}