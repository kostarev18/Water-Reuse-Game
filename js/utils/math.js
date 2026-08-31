//js/utils/math.js

function clamp(value, minimum = 0, maximum = 1) {
  return Math.max(minimum, Math.min(maximum, value));
}

function lerp(start, end, amount) {
  return start + (end - start) * amount;
}

function smooth(start, end, value) {
  const amount = clamp((value - start) / (end - start));

  return amount * amount * (3 - 2 * amount);
}

function mix(colorA, colorB, amount) {
  return [
    lerp(colorA[0], colorB[0], amount),
    lerp(colorA[1], colorB[1], amount),
    lerp(colorA[2], colorB[2], amount),
  ];
}