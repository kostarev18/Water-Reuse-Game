//js/water-town/pipe-renderer.js

function createPlayerPipeRenderer(getSystemReport) {
  const BUNDLE_STEM_LENGTH = 13;
  const MIN_LANE_SPACING = 7;
  const MAX_LANE_SPACING = 9;
  const MAX_LANE_OFFSET = 24;

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function getPipePairKey(pipe) {
    return [pipe.fromId, pipe.toId].sort().join("|");
  }

  function getDirectionKey(pipe) {
    return `${pipe.fromId}->${pipe.toId}`;
  }

  /*
    Stable ordering is essential. The same pipe receives the same lane
    whenever the same bundle is rendered.
  */
  function comparePipes(a, b) {
    return (
      getDirectionKey(a).localeCompare(getDirectionKey(b)) ||
      a.type.localeCompare(b.type) ||
      a.id.localeCompare(b.id)
    );
  }

  function getVector(start, end) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy);

    if (length < 0.001) {
      return {
        dx: 0,
        dy: 0,
        length: 0,
        ux: 1,
        uy: 0,
        nx: 0,
        ny: 1,
      };
    }

    return {
      dx,
      dy,
      length,
      ux: dx / length,
      uy: dy / length,
      nx: -dy / length,
      ny: dx / length,
    };
  }

  function getPolylineLength(points) {
    let length = 0;

    for (let index = 1; index < points.length; index += 1) {
      length += Math.hypot(
        points[index].x - points[index - 1].x,
        points[index].y - points[index - 1].y,
      );
    }

    return length;
  }

  function getCenteredOffset(index, count, spacing) {
    return (index - (count - 1) * 0.5) * spacing;
  }

  /*
    A bundle contains only pipes between the same two facilities,
    regardless of direction. Pipes elsewhere on the map never affect
    lane or colour calculations for this pair.
  */
  function getMatchingPipes(pipe, pipes) {
    const pairKey = getPipePairKey(pipe);

    return pipes
      .filter(
        (otherPipe) =>
          otherPipe.points &&
          otherPipe.points.length >= 2 &&
          getPipePairKey(otherPipe) === pairKey,
      )
      .sort(comparePipes);
  }

  function getSameDirectionPipes(pipe, matchingPipes) {
    return matchingPipes
      .filter(
        (otherPipe) =>
          otherPipe.fromId === pipe.fromId &&
          otherPipe.toId === pipe.toId,
      )
      .sort(comparePipes);
  }

  /*
    This is the only reverse-pipe check in the entire file.
    It expects the already pair-filtered matchingPipes collection.
  */
  function hasReversePipe(pipe, matchingPipes) {
    return matchingPipes.some(
      (otherPipe) =>
        otherPipe.id !== pipe.id &&
        otherPipe.fromId === pipe.toId &&
        otherPipe.toId === pipe.fromId,
    );
  }

  /*
    Directional colour is intentionally pair-local.

    A pipe only receives its reverse shade when its own A↔B pair contains
    a pipe travelling the opposite way. Adding pipes anywhere else cannot
    alter this pipe's colour.
  */
  function getDirectionalPipeColor(
    pipe,
    style,
    isCorrect,
    isWarning,
    matchingPipes,
  ) {
    if (isWarning) {
      return "#E23D32";
    }

    const baseColor = isCorrect
      ? style.color
      : style.mutedColor;

    if (!hasReversePipe(pipe, matchingPipes)) {
      return baseColor;
    }

    const directionKey = getDirectionKey(pipe);
    const reverseDirectionKey =
      `${pipe.toId}->${pipe.fromId}`;

    /*
      One direction consistently uses the standard water-type colour.
      The exact reverse direction consistently uses the companion shade.
      Adding a third/fourth parallel pipe does not change either role.
    */
    const usesBaseColor =
      directionKey < reverseDirectionKey;

    if (usesBaseColor) {
      return baseColor;
    }

    return isCorrect
      ? style.reverseColor
      : style.reverseMutedColor;
  }

  /*
    Lane policy:

    One-way bundle:
    - pipes are centered as a conventional parallel group.

    Bidirectional bundle:
    - one direction uses negative offsets;
    - the reverse direction uses positive offsets;
    - each extra pipe expands away from the centre;
    - no route may be assigned the opposing direction's lane.

    With a minimum 7px centreline gap and ~4px outlined pipe width,
    adjacent rendered lanes retain a visible gap.
  */
  function getBundleLaneOffset(pipe, pipes, style) {
    const matchingPipes = getMatchingPipes(pipe, pipes);
    const sameDirection = getSameDirectionPipes(
      pipe,
      matchingPipes,
    );

    const laneSpacing = clamp(
      style.width + 4.8,
      MIN_LANE_SPACING,
      MAX_LANE_SPACING,
    );

    const directionIndex = sameDirection.findIndex(
      (otherPipe) => otherPipe.id === pipe.id,
    );

    const safeDirectionIndex = Math.max(0, directionIndex);

    if (!hasReversePipe(pipe, matchingPipes)) {
      const bundleIndex = matchingPipes.findIndex(
        (otherPipe) => otherPipe.id === pipe.id,
      );

      return clamp(
        getCenteredOffset(
          Math.max(0, bundleIndex),
          Math.max(1, matchingPipes.length),
          laneSpacing,
        ),
        -MAX_LANE_OFFSET,
        MAX_LANE_OFFSET,
      );
    }

    const directionKey = getDirectionKey(pipe);
    const reverseDirectionKey =
      `${pipe.toId}->${pipe.fromId}`;

    /*
      The first pipe in one direction sits at -0.5 lane,
      the first pipe in the reverse direction at +0.5 lane.
      Additional same-direction pipes move farther outward:
      -0.5, -1.5, -2.5 ... or +0.5, +1.5, +2.5 ...
    */
    const directionSide =
      directionKey < reverseDirectionKey ? -1 : 1;

    const laneOffset =
      directionSide *
      (laneSpacing * (0.5 + safeDirectionIndex));

    return clamp(
      laneOffset,
      -MAX_LANE_OFFSET,
      MAX_LANE_OFFSET,
    );
  }

  /*
    Physical endpoints remain attached to the facilities. The mid-route
    corridor shifts to the assigned lane, making nearby connections readable.
  */
  function getPipeRoute(pipe, pipes, style) {
    const start = pipe.points[0];
    const end = pipe.points[pipe.points.length - 1];
    const vector = getVector(start, end);

    if (vector.length < 0.001) {
      return {
        points: [start, end],
        curveRoute: false,
        length: 0,
      };
    }

    const matchingPipes = getMatchingPipes(pipe, pipes);

    if (matchingPipes.length === 1) {
      const gentleCurve = Math.min(
        2.5,
        vector.length * 0.018,
      );

      return {
        points: [
          start,
          {
            x:
              (start.x + end.x) * 0.5 +
              vector.nx * gentleCurve,
            y:
              (start.y + end.y) * 0.5 +
              vector.ny * gentleCurve,
          },
          end,
        ],
        curveRoute: true,
        length: vector.length,
      };
    }

    const laneOffset = getBundleLaneOffset(
      pipe,
      pipes,
      style,
    );

    const stemLength = Math.min(
      BUNDLE_STEM_LENGTH,
      Math.max(5, vector.length * 0.22),
    );

    const laneStart = {
      x:
        start.x +
        vector.ux * stemLength +
        vector.nx * laneOffset,
      y:
        start.y +
        vector.uy * stemLength +
        vector.ny * laneOffset,
    };

    const laneEnd = {
      x:
        end.x -
        vector.ux * stemLength +
        vector.nx * laneOffset,
      y:
        end.y -
        vector.uy * stemLength +
        vector.ny * laneOffset,
    };

    const points = [
      start,
      laneStart,
      laneEnd,
      end,
    ];

    return {
      points,
      curveRoute: false,
      length: getPolylineLength(points),
    };
  }

  function buildPath(context, route) {
    const points = route?.points;

    if (!points || points.length < 2) {
      return;
    }

    context.beginPath();
    context.moveTo(points[0].x, points[0].y);

    if (route.curveRoute && points.length === 3) {
      context.quadraticCurveTo(
        points[1].x,
        points[1].y,
        points[2].x,
        points[2].y,
      );
      return;
    }

    const cornerRadius = 3.5;

    for (let index = 1; index < points.length - 1; index += 1) {
      const previous = points[index - 1];
      const current = points[index];
      const next = points[index + 1];

      const incoming = getVector(previous, current);
      const outgoing = getVector(current, next);

      const radius = Math.min(
        cornerRadius,
        incoming.length * 0.3,
        outgoing.length * 0.3,
      );

      if (radius < 0.5) {
        context.lineTo(current.x, current.y);
        continue;
      }

      const beforeCorner = {
        x: current.x - incoming.ux * radius,
        y: current.y - incoming.uy * radius,
      };

      const afterCorner = {
        x: current.x + outgoing.ux * radius,
        y: current.y + outgoing.uy * radius,
      };

      context.lineTo(beforeCorner.x, beforeCorner.y);
      context.quadraticCurveTo(
        current.x,
        current.y,
        afterCorner.x,
        afterCorner.y,
      );
    }

    const last = points[points.length - 1];
    context.lineTo(last.x, last.y);
  }

  function getQuadraticPoint(start, control, end, t) {
    const inverseT = 1 - t;

    return {
      x:
        inverseT * inverseT * start.x +
        2 * inverseT * t * control.x +
        t * t * end.x,
      y:
        inverseT * inverseT * start.y +
        2 * inverseT * t * control.y +
        t * t * end.y,
    };
  }

  function getQuadraticTangent(start, control, end, t) {
    return {
      x:
        2 * (1 - t) * (control.x - start.x) +
        2 * t * (end.x - control.x),
      y:
        2 * (1 - t) * (control.y - start.y) +
        2 * t * (end.y - control.y),
    };
  }

  function getPointOnRoute(route, progress) {
    const points = route?.points;

    if (!points || points.length < 2) {
      return null;
    }

    if (route.curveRoute && points.length === 3) {
      const point = getQuadraticPoint(
        points[0],
        points[1],
        points[2],
        progress,
      );

      const tangent = getQuadraticTangent(
        points[0],
        points[1],
        points[2],
        progress,
      );

      return {
        x: point.x,
        y: point.y,
        angle: Math.atan2(tangent.y, tangent.x),
      };
    }

    const routeLength =
      route.length || getPolylineLength(points);

    if (routeLength < 0.001) {
      return null;
    }

    const targetDistance = routeLength * progress;
    let travelled = 0;

    for (let index = 1; index < points.length; index += 1) {
      const start = points[index - 1];
      const end = points[index];
      const vector = getVector(start, end);

      if (vector.length < 0.001) {
        continue;
      }

      if (travelled + vector.length >= targetDistance) {
        const localProgress =
          (targetDistance - travelled) / vector.length;

        return {
          x: start.x + vector.dx * localProgress,
          y: start.y + vector.dy * localProgress,
          angle: Math.atan2(vector.dy, vector.dx),
        };
      }

      travelled += vector.length;
    }

    const beforeLast = points[points.length - 2];
    const last = points[points.length - 1];

    return {
      x: last.x,
      y: last.y,
      angle: Math.atan2(
        last.y - beforeLast.y,
        last.x - beforeLast.x,
      ),
    };
  }

  function drawMovingArrow(
    context,
    route,
    color,
    time,
    isWarning,
    opacity,
  ) {
    const routeLength =
      route?.length || getPolylineLength(route?.points || []);

    if (routeLength < 0.001) {
      return;
    }

    const shortRoute = routeLength < 62;
    const startProgress = shortRoute ? 0.25 : 0.2;
    const endProgress = shortRoute ? 0.75 : 0.8;
    const speed = isWarning ? 0.00028 : 0.00052;
    const phase = (time * speed) % 1;

    const arrow = getPointOnRoute(
      route,
      startProgress +
        (endProgress - startProgress) * phase,
    );

    if (!arrow) {
      return;
    }

    const pulse = 0.72 + 0.28 * Math.sin(time * 0.009);
    const scale =
      (shortRoute ? 0.84 : 1) *
      (0.9 + pulse * 0.16);

    const shaftLength = 4.7 * scale;
    const headLength = 3.35 * scale;
    const headHalfWidth = 1.85 * scale;
    const shaftStart = -shaftLength * 0.68;
    const shaftEnd = shaftLength * 0.12;
    const arrowTip = shaftEnd + headLength;
    const arrowBase = shaftEnd - 0.45;

    context.save();
    context.translate(arrow.x, arrow.y);
    context.rotate(arrow.angle);
    context.globalAlpha = opacity * (0.76 + pulse * 0.24);
    context.lineCap = "round";
    context.lineJoin = "round";

    context.strokeStyle = "rgba(19, 33, 29, 0.82)";
    context.lineWidth = 2.2;
    context.beginPath();
    context.moveTo(shaftStart, 0);
    context.lineTo(shaftEnd, 0);
    context.moveTo(arrowBase, -headHalfWidth);
    context.lineTo(arrowTip, 0);
    context.lineTo(arrowBase, headHalfWidth);
    context.stroke();

    context.strokeStyle = color;
    context.lineWidth = 1.15;
    context.beginPath();
    context.moveTo(shaftStart, 0);
    context.lineTo(shaftEnd, 0);
    context.moveTo(arrowBase, -headHalfWidth);
    context.lineTo(arrowTip, 0);
    context.lineTo(arrowBase, headHalfWidth);
    context.stroke();

    context.restore();
  }

  function drawWarningMarker(context, route) {
    const marker = getPointOnRoute(route, 0.5);

    if (!marker) {
      return;
    }

    context.save();
    context.fillStyle = "#E23D32";
    context.strokeStyle = "rgba(19, 33, 29, 0.88)";
    context.lineWidth = 1.7;
    context.font = "700 10px system-ui, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.strokeText("!", marker.x, marker.y - 8);
    context.fillText("!", marker.x, marker.y - 8);
    context.restore();
  }

  function drawPipe(context, route, style, color, opacity) {
    context.save();
    context.globalAlpha = opacity;
    context.lineCap = "round";
    context.lineJoin = "round";

    buildPath(context, route);
    context.strokeStyle = "rgba(19, 33, 29, 0.84)";
    context.lineWidth = style.width + 1.35;
    context.stroke();

    buildPath(context, route);
    context.strokeStyle = color;
    context.lineWidth = style.width;
    context.stroke();

    context.restore();
  }

  function drawPlayerPipes(context, pipes, time = 0) {
    if (!pipes?.length) {
      return;
    }

    const styles = {
      blackwater: {
        color: "#A84425",
        reverseColor: "#E37A4D",
        mutedColor: "#A05E4B",
        reverseMutedColor: "#C58A76",
        width: 2.6,
      },
      recycled: {
        color: "#7B32C7",
        reverseColor: "#B667E8",
        mutedColor: "#8960AE",
        reverseMutedColor: "#B38BCB",
        width: 2.65,
      },
      treated: {
        color: "#008EAA",
        reverseColor: "#31BDD1",
        mutedColor: "#4D8896",
        reverseMutedColor: "#7AB8C1",
        width: 2.6,
      },
    };

    const systemReport = getSystemReport();

    const drawablePipes = pipes
      .map((pipe) => {
        const style = styles[pipe.type];

        if (!style || !pipe.points || pipe.points.length < 2) {
          return null;
        }

        const isCorrect =
          systemReport?.correctPipeIds?.has(pipe.id) ?? false;

        const isWarning =
          systemReport?.warningPipeIds?.has(pipe.id) ?? false;

        const matchingPipes = getMatchingPipes(
          pipe,
          pipes,
        );

        return {
          pipe,
          style,
          route: getPipeRoute(pipe, pipes, style),
          isCorrect,
          isWarning,
          color: getDirectionalPipeColor(
            pipe,
            style,
            isCorrect,
            isWarning,
            matchingPipes,
          ),
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.pipe.id.localeCompare(b.pipe.id));

    /*
      Exploratory routes render first. Validated routes remain visible above
      them without changing geometry, direction, or palette assignments.
    */
    drawablePipes.sort((a, b) => {
      const priority = (item) =>
        item.isCorrect ? 2 : item.isWarning ? 1 : 0;

      return priority(a) - priority(b);
    });

    for (const item of drawablePipes) {
      const opacity =
        item.isCorrect || item.isWarning ? 1 : 0.78;

      drawPipe(
        context,
        item.route,
        item.style,
        item.color,
        opacity,
      );
    }

    for (const item of drawablePipes) {
      const arrowOpacity =
        item.isCorrect || item.isWarning ? 1 : 0.72;

      drawMovingArrow(
        context,
        item.route,
        item.color,
        time,
        item.isWarning,
        arrowOpacity,
      );

      if (item.isWarning) {
        drawWarningMarker(context, item.route);
      }
    }
  }

  return {
    drawPlayerPipes,
  };
}