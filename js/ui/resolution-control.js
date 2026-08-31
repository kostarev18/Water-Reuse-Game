//js/ui/resolution-control.js

function setupResolutionControl(dependencies) {
  const {
    resolutionSelect,
    setCanvasSize,
    regenerate,
    applyTerrain,
    renderAtlas,
  } = dependencies;

  resolutionSelect.addEventListener("change", () => {
    const [width, height] = resolutionSelect.value
      .split("x")
      .map(Number);

    setCanvasSize(width, height);

    regenerate();

    requestAnimationFrame(() => {
      applyTerrain();

      requestAnimationFrame(() => {
        renderAtlas();
      });
    });
  });
}