//js/utils/terrain-helpers.js

function sampleField(field, x, y, worldWidth, worldHeight, fieldWidth, fieldHeight) {
  if (!field) return -1;

  const gridX = clamp((x / worldWidth) * (fieldWidth - 1), 0, fieldWidth - 1);
  const gridY = clamp((y / worldHeight) * (fieldHeight - 1), 0, fieldHeight - 1);

  const x0 = Math.floor(gridX);
  const y0 = Math.floor(gridY);
  const x1 = Math.min(fieldWidth - 1, x0 + 1);
  const y1 = Math.min(fieldHeight - 1, y0 + 1);

  const amountX = gridX - x0;
  const amountY = gridY - y0;

  const top = lerp(
    field[y0 * fieldWidth + x0],
    field[y0 * fieldWidth + x1],
    amountX,
  );

  const bottom = lerp(
    field[y1 * fieldWidth + x0],
    field[y1 * fieldWidth + x1],
    amountX,
  );

  return lerp(top, bottom, amountY);
}