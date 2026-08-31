//js/utils/canvas-images.js

function drawImageContain(context, image, centerX, centerY, maxSize) {
  if (!image?.complete || !image.naturalWidth || !image.naturalHeight) {
    return false;
  }

  const aspect = image.naturalWidth / image.naturalHeight;

  let width;
  let height;

  if (aspect >= 1) {
    width = maxSize;
    height = maxSize / aspect;
  } else {
    height = maxSize;
    width = maxSize * aspect;
  }

  context.drawImage(
    image,
    centerX - width / 2,
    centerY - height / 2,
    width,
    height,
  );

  return true;
}