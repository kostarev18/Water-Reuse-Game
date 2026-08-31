//js/water-town/facility-geometry.js

function createFacilityGeometryTools() {
  function getFacilityHitRadius(facility) {
    if (facility.type === "plant") return 25;
    if (facility.type === "tank") return 21;
    if (facility.type === "garden") return 23;
    if (facility.type === "environment") return 14; 

    return 19;
  }

  function findFacilityAt(waterTown, townZoomed, worldX, worldY) {
    if (!waterTown || !townZoomed) {
      return null;
    }

    for (let index = waterTown.facilities.length - 1; index >= 0; index--) {
      const facility = waterTown.facilities[index];
      const radius = getFacilityHitRadius(facility);

      if (Math.hypot(worldX - facility.x, worldY - facility.y) <= radius) {
        return facility;
      }
    }

    return null;
  }

  function getCityLabelPosition(town) {
    const facilities = town.facilities;
    let topY = town.y;

    for (const facility of facilities) {
      topY = Math.min(
        topY,
        facility.y - getFacilityHitRadius(facility),
      );
    }

    return {
      x: town.x,
      y: topY - 22,
    };
  }

  return {
    getFacilityHitRadius,
    findFacilityAt,
    getCityLabelPosition,
  };
}