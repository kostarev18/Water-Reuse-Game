//js/utils/field-utils.js

function invertMask(mask, width, height) {
  const output = new Uint8Array(width * height);

  for (let index = 0; index < output.length; index++) {
    output[index] = mask[index] ? 0 : 1;
  }

  return output;
}

function distanceFieldSized(mask, width, height) {
  const infinity = 1e9;
  const distance = new Float32Array(width * height);

  for (let index = 0; index < distance.length; index++) {
    distance[index] = mask[index] ? 0 : infinity;
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      let value = distance[index];

      if (x > 0) value = Math.min(value, distance[index - 1] + 1);
      if (y > 0) value = Math.min(value, distance[index - width] + 1);

      if (x > 0 && y > 0) {
        value = Math.min(value, distance[index - width - 1] + Math.SQRT2);
      }

      if (x < width - 1 && y > 0) {
        value = Math.min(value, distance[index - width + 1] + Math.SQRT2);
      }

      distance[index] = value;
    }
  }

  for (let y = height - 1; y >= 0; y--) {
    for (let x = width - 1; x >= 0; x--) {
      const index = y * width + x;
      let value = distance[index];

      if (x < width - 1) value = Math.min(value, distance[index + 1] + 1);
      if (y < height - 1) value = Math.min(value, distance[index + width] + 1);

      if (x < width - 1 && y < height - 1) {
        value = Math.min(value, distance[index + width + 1] + Math.SQRT2);
      }

      if (x > 0 && y < height - 1) {
        value = Math.min(value, distance[index + width - 1] + Math.SQRT2);
      }

      distance[index] = value;
    }
  }

  return distance;
}

function distanceField(mask, width, height) {
  const distance = new Float32Array(width * height);

  distance.fill(1e5);

  const queue = [];
  let head = 0;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const index = y * width + x;

      if (
        mask[index] !== mask[index - 1] ||
        mask[index] !== mask[index + 1] ||
        mask[index] !== mask[index - width] ||
        mask[index] !== mask[index + width]
      ) {
        distance[index] = 0;
        queue.push(index);
      }
    }
  }

  const neighbours = [-1, 1, -width, width];

  while (head < queue.length) {
    const current = queue[head++];
    const nextDistance = distance[current] + 1;

    for (const offset of neighbours) {
      const next = current + offset;

      if (next < 0 || next >= width * height) continue;

      const isLeftWrap = offset === -1 && current % width === 0;
      const isRightWrap = offset === 1 && current % width === width - 1;

      if (isLeftWrap || isRightWrap) continue;

      if (nextDistance < distance[next]) {
        distance[next] = nextDistance;
        queue.push(next);
      }
    }
  }

  return distance;
}

function smoothRiverPath(points, steps = 6) {
  if (points.length < 3) return points;

  const output = [];

  for (let index = 0; index < points.length - 1; index++) {
    const p0 = points[Math.max(0, index - 1)];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[Math.min(points.length - 1, index + 2)];

    for (let step = 0; step < steps; step++) {
      const amount = step / steps;
      const amountSquared = amount * amount;
      const amountCubed = amountSquared * amount;

      output.push({
        x:
          0.5 *
          (2 * p1.x +
            (-p0.x + p2.x) * amount +
            (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * amountSquared +
            (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * amountCubed),
        y:
          0.5 *
          (2 * p1.y +
            (-p0.y + p2.y) * amount +
            (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * amountSquared +
            (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * amountCubed),
      });
    }
  }

  output.push(points[points.length - 1]);

  return output;
}