//js/water-town/assets.js

function createWaterTownAssets(onLoad) {
  const houseIcons = [];
  const gardenIcons = [];

  const waterPlantIcon = new Image();
  waterPlantIcon.src = "assets/water_plant.svg";
  waterPlantIcon.onload = onLoad;

  const waterReuseTankIcon = new Image();
  waterReuseTankIcon.src = "assets/water_reuse_tank.svg";
  waterReuseTankIcon.onload = onLoad;

  const fountainIcon = new Image();
  fountainIcon.src = "assets/fountain.svg";
  fountainIcon.onload = onLoad;

  const toiletIcon = new Image();
  toiletIcon.src = "assets/toilet.svg";
  toiletIcon.onload = onLoad;

  const poolIcon = new Image();
  poolIcon.src = "assets/pool.svg";
  poolIcon.onload = onLoad;

  const laundryIcon = new Image();
  laundryIcon.src = "assets/laundry.svg";
  laundryIcon.onload = onLoad;

  for (let index = 1; index <= 2; index++) {
    const image = new Image();

    image.src = `assets/garden${index}.svg`;
    image.onload = onLoad;

    gardenIcons.push(image);
  }

  for (let index = 1; index <= 4; index++) {
    const image = new Image();

    image.src = `assets/house${index}.svg`;
    image.onload = onLoad;

    houseIcons.push(image);
  }

  return {
    houseIcons,
    gardenIcons,
    waterPlantIcon,
    waterReuseTankIcon,
    fountainIcon,
    toiletIcon,
    poolIcon,
    laundryIcon,
  };
}