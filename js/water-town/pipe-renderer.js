function createPlayerPipeRenderer(getSystemReport) {
  function drawPlayerPipes(context, pipes) {
    if (!pipes?.length) return;

    const styles = {
      blackwater: { color: "#5a4433", width: 3.2 },
      recycled: { color: "#9b59d0", width: 3.4 },
      treated: { color: "#28a76a", width: 3.0 },
    };

    const systemReport = getSystemReport();

    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";

    for (const pipe of pipes) {
      const style = styles[pipe.type];

      const isCorrect = systemReport?.correctPipeIds.has(pipe.id);
      const isWarning = systemReport?.warningPipeIds.has(pipe.id);

      if (!style || pipe.points.length < 2) continue;

      function drawPath() {
        context.beginPath();
        context.moveTo(pipe.points[0].x, pipe.points[0].y);

        for (let index = 1; index < pipe.points.length; index++) {
          const previous = pipe.points[index - 1];
          const current = pipe.points[index];

          context.quadraticCurveTo(
            previous.x,
            previous.y,
            current.x,
            current.y,
          );
        }
      }

      drawPath();
      context.strokeStyle = "rgba(250, 244, 226, 0.75)";
      context.lineWidth = style.width + 2.3;
      context.stroke();

      drawPath();
      context.strokeStyle = isWarning
        ? "#d9473f"
        : isCorrect
          ? "#2f8a58"
          : style.color;
      context.lineWidth = style.width;
      context.stroke();

      if (isWarning) {
        const midpoint =
          pipe.points[Math.floor(pipe.points.length / 2)];

        context.save();
        context.fillStyle = "#d9473f";
        context.font = "700 15px system-ui, sans-serif";
        context.fillText("!", midpoint.x - 3, midpoint.y + 5);
        context.restore();
      }
    }

    context.restore();
  }

  return {
    drawPlayerPipes,
  };
}