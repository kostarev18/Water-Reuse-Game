//js/ui/cloud-controls.js

function setupCloudControls(dependencies) {
  const {
    cloudLayer,
    cloudsButton,
    cloudDensity,
    cloudDensityOut,
    cloudTools,
  } = dependencies;

  cloudsButton.addEventListener("click", () => {
    const visible = cloudLayer.classList.toggle("visible");

    cloudsButton.textContent = visible
      ? "Hide light clouds"
      : "Show light clouds";

    if (visible) {
      cloudTools.generateLightClouds();
    }
  });

  cloudDensity.addEventListener("input", () => {
    cloudDensityOut.textContent = `${cloudDensity.value}%`;

    if (cloudLayer.classList.contains("visible")) {
      cloudTools.generateLightClouds();
    }
  });
}