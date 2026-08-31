//js/ui/clouds.js

function createCloudTools(cloudLayer, cloudDensityInput) {
  const cloudSource = "assets/cloud.png";

  function createLightCloud(left, top, scale, duration, delay, thin = false) {
    const cloud = document.createElement("div");

    cloud.className = "atlasCloud";

    if (thin) {
      cloud.classList.add("thin");
    }

    cloud.style.left = `${left}%`;
    cloud.style.top = `${top}%`;
    cloud.style.scale = scale;
    cloud.style.animationDuration = `${duration}s`;
    cloud.style.animationDelay = `${delay}s`;

    cloudLayer.appendChild(cloud);
  }

  function createCloudCluster(left, top, scale, duration, delay) {
    const cluster = document.createElement("div");

    cluster.className = "cloudCluster";
    cluster.style.left = `${left}%`;
    cluster.style.top = `${top}%`;
    cluster.style.setProperty("--duration", `${duration}s`);
    cluster.style.setProperty("--delay", `${delay}s`);
    cluster.style.scale = scale;

    const layersInCluster = 6 + Math.floor(Math.random() * 6);

    for (let index = 0; index < layersInCluster; index++) {
      const image = document.createElement("img");

      image.className = "cloudSprite";
      image.src = cloudSource;
      image.alt = "";

      const x = -150 + Math.random() * 300;
      const y = -75 + Math.random() * 150;
      const layerScale = 0.45 + Math.random() * 0.75;
      const opacity = 0.1 + Math.random() * 0.13;
      const blur = 1.5 + Math.random() * 5;

      image.style.transform =
        `translate(${x}px, ${y}px) scale(${layerScale})`;

      image.style.setProperty("--opacity", opacity);
      image.style.setProperty("--blur", `${blur}px`);

      cluster.appendChild(image);
    }

    cloudLayer.appendChild(cluster);
  }

  function generateLightClouds() {
    cloudLayer.innerHTML = "";

    const density = Number(cloudDensityInput.value) / 100;

    cloudLayer.style.setProperty(
      "--cloud-opacity",
      0.18 + density * 0.42,
    );

    const clusterCount = Math.max(1, Math.round(density * 10));

    for (let index = 0; index < clusterCount; index++) {
      const left = Math.random() * 100;
      const top = 5 + Math.random() * 80;
      const scale = 0.5 + Math.random() * 0.85;
      const duration = 75 + Math.random() * 55;
      const delay = -Math.random() * duration;

      createCloudCluster(left, top, scale, duration, delay);
    }
  }

  return {
    generateLightClouds,
  };
}