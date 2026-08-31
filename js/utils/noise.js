//js/utils/noise.js

function perlin(seed) {
  const random = rng(seed);

  let permutation = Array.from({ length: 256 }, (_, index) => index);

  for (let index = 255; index > 0; index--) {
    const randomIndex = Math.floor(random() * (index + 1));

    [permutation[index], permutation[randomIndex]] = [
      permutation[randomIndex],
      permutation[index],
    ];
  }

  permutation = permutation.concat(permutation);

  const fade = (value) =>
    value * value * value * (value * (value * 6 - 15) + 10);

  const gradient = (hash, x, y) =>
    (hash & 1 ? -x : x) + (hash & 2 ? -y : y);

  return (x, y) => {
    const gridX = Math.floor(x) & 255;
    const gridY = Math.floor(y) & 255;

    const localX = x - Math.floor(x);
    const localY = y - Math.floor(y);

    const blendX = fade(localX);
    const blendY = fade(localY);

    const topLeft = permutation[gridX] + gridY;
    const topRight = permutation[gridX + 1] + gridY;

    return lerp(
      lerp(
        gradient(permutation[topLeft], localX, localY),
        gradient(permutation[topRight], localX - 1, localY),
        blendX,
      ),
      lerp(
        gradient(permutation[topLeft + 1], localX, localY - 1),
        gradient(permutation[topRight + 1], localX - 1, localY - 1),
        blendX,
      ),
      blendY,
    );
  };
}

function fb(noise, x, y) {
  let total = 0;
  let amplitude = 0.54;
  let frequency = 1;
  let normalizer = 0;

  for (let octave = 0; octave < 5; octave++) {
    total += noise(x * frequency, y * frequency) * amplitude;
    normalizer += amplitude;

    amplitude *= 0.5;
    frequency *= 2.02;
  }

  return total / normalizer;
}