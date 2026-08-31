//js/utils/geometry.js

function key(a, b) {
  return a < b ? `${a},${b}` : `${b},${a}`;
}

function pointKey(point) {
  return `${Math.round(point[0] * 1000)},${Math.round(point[1] * 1000)}`;
}