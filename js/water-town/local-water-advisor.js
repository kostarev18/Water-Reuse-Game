(function () {
  /*
    No fixed model ID here.

    WebLLM's available models can differ by library version. This code reads
    the actual model list at runtime and chooses a small instruction model
    from that list.
  */
  const PREFERRED_MODEL_NAME_PARTS = [
  "SmolLM2-1.7B-Instruct-q4f32_1-MLC",
  "Llama-3.2-1B-Instruct-q4f32_1-MLC",
  "Qwen2.5-1.5B-Instruct-q4f32_1-MLC",
  "Qwen2.5-0.5B-Instruct-q4f32_1-MLC",
  "Qwen3-0.6B-q4f32_1-MLC",
];

  let webllm = null;
  let engine = null;
  let loadingPromise = null;
  let selectedModelId = null;

  function hasWebGpu() {
    return Boolean(navigator.gpu);
  }

function getFallbackHint(gameFacts) {
  const problems = Array.isArray(gameFacts?.problems)
    ? gameFacts.problems
    : [];

  if (gameFacts?.isSolved) {
    return {
      headline: "Wonderful water work!",
      hint:
        "Hooray! Your water journey is flowing beautifully.",
      severity: "success",
      source: "rules",
    };
  }

  if (problems.length > 0) {
    return {
      headline: "One little clue",
      hint:
        "You are very close. Follow the arrows and see where this water should travel next.",
      severity: "warning",
      source: "rules",
    };
  }

  return {
    headline: "Let’s explore",
    hint:
      "Follow each tiny arrow and see where every kind of water travels.",
    severity: "info",
    source: "rules",
  };
}

  async function loadWebLlm() {
    if (webllm) {
      return webllm;
    }

    webllm = await import(
      "https://esm.run/@mlc-ai/web-llm"
    );

    return webllm;
  }

  function getAvailableModels(library) {
    return Array.isArray(
      library.prebuiltAppConfig?.model_list,
    )
      ? library.prebuiltAppConfig.model_list
      : [];
  }

  function chooseModelId(library) {
    const models = getAvailableModels(library);

    if (!models.length) {
      throw new Error(
        "WebLLM loaded, but did not provide a model list.",
      );
    }

    const modelIds = models.map((model) => model.model_id);

    console.log(
      "Water Advisor: WebLLM models available in this version:",
      modelIds,
    );

    for (const namePart of PREFERRED_MODEL_NAME_PARTS) {
      const match = models.find((model) =>
        model.model_id.includes(namePart),
      );

      if (match) {
        return match.model_id;
      }
    }

    /*
      Last-resort development fallback.
      It only chooses IDs that look small. You should see the selected ID
      in the Console and can later make it a fixed tested choice.
    */
    const smallFallback = models.find((model) =>
      /0\.5b|0\.6b|1b|1\.5b|1\.7b|small/i.test(
        model.model_id,
      ),
    );

    if (smallFallback) {
      return smallFallback.model_id;
    }

    throw new Error(
      "No tested small local model was found. Open the Console and choose a model ID from the displayed list.",
    );
  }

  function parseModelJson(text, fallback) {
    const match = String(text).match(/\{[\s\S]*\}/);

    if (!match) {
      return fallback;
    }

    try {
      const data = JSON.parse(match[0]);

      const severities = new Set([
        "info",
        "warning",
        "success",
      ]);

      return {
        headline: String(
          data.headline || fallback.headline,
        ).slice(0, 100),

        hint: String(
          data.hint || fallback.hint,
        ).slice(0, 240),

        severity: severities.has(data.severity)
          ? data.severity
          : fallback.severity,

        source: "local-ai",
      };
    } catch {
      return fallback;
    }
  }

function makePrompt(gameFacts) {
  return `
You are Pippa, a cheerful water helper in a water-routing puzzle game
for children aged 7 to 11.

Use ONLY GAME FACTS below.
Never invent pipes, facilities, water types, missing routes, rules,
or validation results.

The fields "problems", "warningPipeIds", "correctPipeIds",
"isSolved", and "hasRunSystem" are authoritative.

If hasRunSystem is false:
- Do not say a pipe is correct or incorrect.
- Mention one real current pipe type or facility from GAME FACTS.
- Invite the player to press the Run button when ready.

If hasRunSystem is true and isSolved is true:
- Celebrate warmly.
- Mention the real number of pipes or one real facility.

If hasRunSystem is true and problems has entries:
- Give one kind, practical clue based on the first real problem.
- Mention a real water type, pipe, or facility only if it appears in
  GAME FACTS.

Use short, simple, kind sentences.
Keep the hint under 22 words.
Do not use markdown.
Do not say you are an AI.

Return JSON only:
{
  "headline": "short cheerful title",
  "hint": "one child-friendly clue about the real current state",
  "severity": "info"
}

GAME FACTS:
${JSON.stringify(gameFacts)}
`.trim();
}

  async function prepare(onProgress = () => {}) {
    if (!hasWebGpu()) {
      throw new Error(
        "WebGPU is unavailable. Use Chrome or Edge, opened at localhost or HTTPS.",
      );
    }

    if (engine) {
      return engine;
    }

    if (loadingPromise) {
      return loadingPromise;
    }

    loadingPromise = (async () => {
      const library = await loadWebLlm();

      selectedModelId =
        selectedModelId || chooseModelId(library);

      console.log(
        "Water Advisor: loading local model:",
        selectedModelId,
      );

      onProgress({
        text: `Downloading local model: ${selectedModelId}`,
        progress: 0,
      });

      const createdEngine =
        await library.CreateMLCEngine(
          selectedModelId,
          {
            initProgressCallback(progress) {
              console.log(
                "Water Advisor model progress:",
                progress,
              );

              onProgress({
                text:
                  progress.text ||
                  "Preparing local Water Advisor…",
                progress:
                  typeof progress.progress === "number"
                    ? progress.progress
                    : null,
              });
            },
          },
        );

      engine = createdEngine;

      onProgress({
        text: "Local Water Advisor is ready.",
        progress: 1,
      });

      return engine;
    })();

    try {
      return await loadingPromise;
    } catch (error) {
      engine = null;
      selectedModelId = null;
      loadingPromise = null;
      throw error;
    }
  }

  async function getHint(
    gameFacts,
    onProgress = () => {},
  ) {
    const fallback = getFallbackHint(gameFacts);

    if (!hasWebGpu()) {
      return fallback;
    }

    try {
      const localEngine = await prepare(onProgress);

      onProgress({
        text: "Thinking locally…",
        progress: null,
      });

      const response =
        await localEngine.chat.completions.create({
            messages: [
            {
                role: "system",
                content:
                "You are brief, helpful, accurate, and strictly grounded in the supplied game facts. Return JSON only.",
            },
            {
                role: "user",
                content: makePrompt(gameFacts),
            },
            ],
            temperature: 0.55,
            top_p: 0.9,
            max_tokens: 120,
        });

      const text =
        response.choices?.[0]?.message?.content || "";

      return parseModelJson(text, fallback);
    } catch (error) {
      console.error(
        "Water Advisor failed to load or run:",
        error,
      );

      onProgress({
        text:
          "Local AI could not load. Showing the built-in game hint instead.",
        progress: null,
      });

      return {
        ...fallback,
        localModelError:
          error instanceof Error
            ? error.message
            : String(error),
      };
    }
  }

  window.WaterTownLocalAdvisor = {
    isSupported: hasWebGpu,
    prepare,
    getHint,

    /*
      Helpful for debugging from DevTools:
      WaterTownLocalAdvisor.getSelectedModelId()
    */
    getSelectedModelId() {
      return selectedModelId;
    },
  };
})();