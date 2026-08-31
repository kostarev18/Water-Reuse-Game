//js/ui/fullscreen-control.js

function setupFullscreenControl(button, targetElement) {
  button.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await targetElement.requestFullscreen();
      }
    } catch (error) {
      console.error("Fullscreen failed:", error);
    }
  });
}