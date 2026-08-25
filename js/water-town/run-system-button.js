function setupRunSystemButton(button, onRunSystem) {
  button.addEventListener("click", () => {
    onRunSystem();
  });
}