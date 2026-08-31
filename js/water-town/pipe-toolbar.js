//js/water-town/pipe-toolbar.js

function setupPipeToolbar(options) {
  const {
    onToolChange,
  } = options;

  const buttons = document.querySelectorAll(".pipe-tool");

  for (const button of buttons) {
    button.addEventListener("click", () => {
      const pipeType = button.dataset.pipeType;

      for (const otherButton of buttons) {
        otherButton.classList.remove("active");
      }

      button.classList.add("active");
      onToolChange(pipeType);
    });
  }
}