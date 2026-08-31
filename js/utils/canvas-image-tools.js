//js/utils/canvas-image-tools.js

function drawImageContain(context, image, centerX, centerY, maxSize) {
  if (!image || !image.complete || !image.naturalWidth) {
    return false;
  }

  const scale = Math.min(
    maxSize / image.naturalWidth,
    maxSize / image.naturalHeight,
  );

  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;

  context.drawImage(
    image,
    centerX - width / 2,
    centerY - height / 2,
    width,
    height,
  );

  return true;
}