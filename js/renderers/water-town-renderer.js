//js/renderers/water-town-renderer.js

function createWaterTownRenderer(dependencies) {
  const {
    getWaterTown,
    getTownZoomed,
    getTownLabelsEnabled,
    getPipeStartFacility,
    getHoveredFacility,
    getSelectedFacility,
    getPlayerPipes,
    getSystemReport,
    townOverviewRenderer,
    townRoadRenderer,
    playerPipeRenderer,
    systemFeedbackRenderer,
    facilityGeometryTools,
    houseIcons,
    gardenIcons,
    waterPlantIcon,
    waterReuseTankIcon,
    fountainIcon,
    toiletIcon,
    poolIcon,
    laundryIcon,
    drawImageContain,
  } = dependencies;

  function drawWaterTown(context) {
    const waterTown = getWaterTown();

    if (!waterTown) return;

    const townZoomed = getTownZoomed();
    const showLabels = getTownLabelsEnabled();

    context.save();

    if (!townZoomed) {
      townOverviewRenderer.drawTownOverview(context, waterTown);
      context.restore();
      return;
    }

    townRoadRenderer.drawTownRoads(context, waterTown.roads);
    playerPipeRenderer.drawPlayerPipes(
    context,
    getPlayerPipes(),
    performance.now(),
  );

    if (waterTown.square) {
      const drewFountain = drawImageContain(
        context,
        fountainIcon,
        waterTown.square.x,
        waterTown.square.y,
        30,
      );

      if (!drewFountain) {
        context.save();
        context.fillStyle = "rgba(235, 212, 159, 0.95)";
        context.strokeStyle = "rgba(66, 72, 61, 0.84)";
        context.lineWidth = 1.5;

        context.beginPath();
        context.arc(
          waterTown.square.x,
          waterTown.square.y,
          11,
          0,
          Math.PI * 2,
        );
        context.fill();
        context.stroke();

        context.fillStyle = "rgba(97, 117, 85, 0.95)";
        context.beginPath();
        context.arc(
          waterTown.square.x,
          waterTown.square.y,
          3.2,
          0,
          Math.PI * 2,
        );
        context.fill();

        context.restore();
      }
    }

    const styles = {
      house: { icon: "⌂", fill: "#d58a5d", stroke: "#6c3822" },
      plant: { icon: "≋", fill: "#7352a3", stroke: "#38255a" },
      tank: { icon: "◒", fill: "#8c58bc", stroke: "#462563" },
      garden: { icon: "♣", fill: "#4c9b68", stroke: "#1e5134" },
      toilet: { icon: "♧", fill: "#5f90b8", stroke: "#284f72" },
      pool: { icon: "≈", fill: "#3c9db4", stroke: "#176276" },
      laundry: { icon: "◉", fill: "#d19a53", stroke: "#795424" },

      environment: {
        icon: "≈",
        fill: "#3a8fab",
        stroke: "#15556e",
      },
    };

    for (const facility of waterTown.facilities) {
      const style = styles[facility.type];

      const isPipeStart = facility === getPipeStartFacility();

      const isActiveFacility =
        facility === getHoveredFacility() ||
        facility === getSelectedFacility() ||
        isPipeStart;

      if (isActiveFacility) {
        const shadowSize =
          facilityGeometryTools.getFacilityHitRadius(facility) * 0.9;

        context.save();
        context.fillStyle = "rgba(30, 42, 35, 0.26)";
        context.beginPath();
        context.ellipse(
          facility.x,
          facility.y + shadowSize * 0.45,
          shadowSize,
          shadowSize * 0.32,
          0,
          0,
          Math.PI * 2,
        );
        context.fill();
        context.restore();
      }

      if (isPipeStart) {
        context.save();
        context.strokeStyle = "rgba(63, 112, 104, 0.95)";
        context.lineWidth = 2.2;
        context.setLineDash([3, 3]);
        context.beginPath();
        context.arc(
          facility.x,
          facility.y,
          facilityGeometryTools.getFacilityHitRadius(facility) + 5,
          0,
          Math.PI * 2,
        );
        context.stroke();
        context.setLineDash([]);
        context.restore();
      }

      const iconImage =
        facility.type === "house"
          ? houseIcons[facility.iconIndex ?? 0]
          : facility.type === "plant"
            ? waterPlantIcon
            : facility.type === "tank"
              ? waterReuseTankIcon
              : facility.type === "garden"
                ? gardenIcons[facility.iconIndex ?? 0]
                : facility.type === "toilet"
                  ? toiletIcon
                  : facility.type === "pool"
                    ? poolIcon
                    : facility.type === "laundry"
                      ? laundryIcon
                      : null;

        const iconSize =
          facility.type === "plant"
            ? 42
            : facility.type === "tank"
              ? 34
              : facility.type === "garden"
                ? 38
                : facility.type === "pool"
                  ? 40
                  : facility.type === "laundry"
                    ? 34
                    : facility.type === "environment"
                      ? 24
                      : 30;

      if (
        !drawImageContain(
          context,
          iconImage,
          facility.x,
          facility.y,
          iconSize,
        )
      ) {
        context.fillStyle = "rgba(255, 250, 235, 0.94)";
        context.beginPath();
        context.arc(facility.x, facility.y, 10, 0, Math.PI * 2);
        context.fill();

        context.fillStyle = style.fill;
        context.strokeStyle = style.stroke;
        context.lineWidth = 1.4;
        context.beginPath();
        context.arc(facility.x, facility.y, 7.5, 0, Math.PI * 2);
        context.fill();
        context.stroke();

        context.fillStyle = "#fff";
        context.font = "bold 12px system-ui";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(style.icon, facility.x, facility.y + 0.5);
      }

      if (showLabels && isActiveFacility) {
        context.font = "bold 10px system-ui";
        context.textAlign = "center";
        context.textBaseline = "alphabetic";
        context.lineWidth = 3;
        context.strokeStyle = "rgba(255, 250, 235, 0.92)";
        context.strokeText(
          facility.label,
          facility.x,
          facility.y - 18,
        );
        context.fillStyle = "#2a2d28";
        context.fillText(
          facility.label,
          facility.x,
          facility.y - 18,
        );
      }
    }

    const cityLabel =
      facilityGeometryTools.getCityLabelPosition(waterTown);

    context.font = "bold 14px Georgia, serif";
    context.textAlign = "center";
    context.textBaseline = "alphabetic";
    context.lineWidth = 4;
    context.strokeStyle = "rgba(255, 250, 235, 0.96)";
    context.strokeText(waterTown.name, cityLabel.x, cityLabel.y);
    context.fillStyle = "#243d38";
    context.fillText(waterTown.name, cityLabel.x, cityLabel.y);

    // Facility rings remain in world/map coordinates.
    // The text panel is drawn separately in script.js after ctx.restore().
    systemFeedbackRenderer.drawFacilityFeedback(
      context,
      getSystemReport(),
    );

    context.restore();
  }

  return {
    drawWaterTown,
  };
}