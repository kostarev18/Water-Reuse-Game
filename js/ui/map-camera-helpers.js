//js/ui/map-camera-helpers.js

function createMapCameraHelpers(dependencies) {
  const {
    getCanvas,
    getCamera,
    getCameraTarget,
    getWidth,
    getHeight,
  } = dependencies;

  function clampCameraTarget() {
    const canvas = getCanvas();
    const cameraTarget = getCameraTarget();
    const width = getWidth();
    const height = getHeight();

    const scaledWidth = width * cameraTarget.scale;
    const scaledHeight = height * cameraTarget.scale;

    if (cameraTarget.scale <= 1.001) {
      cameraTarget.scale = 1;
      cameraTarget.x = 0;
      cameraTarget.y = 0;
      return;
    }

    const maximumX = 0;
    const maximumY = 0;
    const minimumX = Math.min(0, canvas.width - scaledWidth);
    const minimumY = Math.min(0, canvas.height - scaledHeight);

    cameraTarget.x = clamp(cameraTarget.x, minimumX, maximumX);
    cameraTarget.y = clamp(cameraTarget.y, minimumY, maximumY);
  }

  function eventToWorldPosition(event) {
    const canvas = getCanvas();
    const camera = getCamera();
    const rectangle = canvas.getBoundingClientRect();

    const screenX =
      ((event.clientX - rectangle.left) * canvas.width) / rectangle.width;

    const screenY =
      ((event.clientY - rectangle.top) * canvas.height) / rectangle.height;

    return {
      x: (screenX - camera.x) / camera.scale,
      y: (screenY - camera.y) / camera.scale,
    };
  }

  return {
    clampCameraTarget,
    eventToWorldPosition,
  };
}