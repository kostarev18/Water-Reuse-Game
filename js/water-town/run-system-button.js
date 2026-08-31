//js/water-town/run-system-button.js

function setupRunSystemButton(button, onRunSystem) {
  button.addEventListener("click", () => {
    onRunSystem();
  });
}