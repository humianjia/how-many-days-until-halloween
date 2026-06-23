(function () {
  function setText(selector, value) {
    document.querySelectorAll(selector).forEach(function (node) {
      node.textContent = value;
    });
  }

  function halloweenTarget(now) {
    var year = now.getFullYear();
    var target = new Date(year, 9, 31);
    if (new Date(now.getFullYear(), now.getMonth(), now.getDate()) > target) {
      target = new Date(year + 1, 9, 31);
    }
    return target;
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("daysUntilTheme", theme);
    } catch (error) {}
  }

  function initTheme() {
    var saved = "spooky";
    try {
      saved = localStorage.getItem("daysUntilTheme") || "spooky";
    } catch (error) {}
    applyTheme(saved);
    document.querySelectorAll("[data-theme-toggle]").forEach(function (button) {
      button.addEventListener("click", function () {
        var current = document.documentElement.getAttribute("data-theme") || "spooky";
        applyTheme(current === "spooky" ? "ember" : "spooky");
      });
    });
  }

  function initPrint() {
    document.querySelectorAll("[data-print-button]").forEach(function (button) {
      button.addEventListener("click", function () {
        window.print();
      });
    });
  }

  function initCostumeGenerator() {
    var form = document.querySelector("[data-costume-generator]");
    var button = document.querySelector("[data-costume-generate]");
    var refresh = document.querySelector("[data-costume-refresh]");
    var output = document.querySelector("[data-costume-output]");
    var details = document.querySelector("[data-costume-details]");
    var body = document.querySelector("[data-costume-body]");
    var pieces = document.querySelector("[data-costume-pieces]");
    var tags = document.querySelector("[data-costume-tags]");
    var fallbackNote = document.querySelector("[data-costume-fallback]");
    var status = document.querySelector("[data-costume-status]");
    var card = document.querySelector("[data-costume-card]");
    if (!form || !button || !refresh || !output || !details || !body || !pieces || !tags || !fallbackNote || !status || !card) {
      return;
    }

    var typingTimer = null;
    var statusTimer = null;
    var ideaHistory = [];

    var labelMap = {
      audience: {
        family: "Family",
        kids: "Kids",
        couples: "Couples",
        teens: "Teens",
        adults: "Adults",
        classroom: "Classroom"
      },
      style: {
        funny: "Funny",
        spooky: "Spooky",
        cute: "Cute",
        classic: "Classic",
        creative: "Creative",
        pop: "Pop culture"
      },
      effort: {
        "last-minute": "Last-minute",
        easy: "Easy",
        medium: "Medium effort",
        statement: "Statement"
      },
      weather: {
        warm: "Warm layers",
        indoor: "Indoor",
        walking: "Walking outside",
        mild: "Mild weather"
      },
      safety: {
        "school-safe": "School-safe",
        "no-makeup": "No makeup",
        "allergy-safe": "Low-contact",
        budget: "Budget",
        photo: "Photo-friendly"
      },
      color: {
        "orange-black": "Orange + black",
        moonlight: "Moonlight silver",
        forest: "Forest green",
        candy: "Candy bright",
        vintage: "Vintage neutrals"
      }
    };

    var directionMap = {
      family: "group costume",
      kids: "kid-friendly look",
      couples: "paired costume",
      teens: "youthful party look",
      adults: "grown-up party look",
      classroom: "class-safe group idea"
    };

    var conceptBlocks = {
      family: [
        { noun: "pumpkin patch", role: "family lineup", setup: "Give each person a produce-style role so the group reads together without exact matching.", accents: ["leaf collars", "crate-sign props", "patch badges"] },
        { noun: "monster movie night", role: "home crew", setup: "Split the group into snacks, ushers, and creatures so the costume feels playful and easy to assign.", accents: ["ticket tags", "striped socks", "lantern buckets"] },
        { noun: "haunted harvest market", role: "weekend market set", setup: "Turn each person into a stall theme such as cider, pumpkins, pies, or apples.", accents: ["chalkboard labels", "apron details", "market totes"] },
        { noun: "storybook ghost parade", role: "photo-first set", setup: "Use a shared palette and individual accessories so everyone looks coordinated in group shots.", accents: ["frame props", "paper moons", "soft capes"] }
      ],
      kids: [
        { noun: "friendly monster hoodie", role: "cozy creature", setup: "Start from layers they already like wearing, then add one bold costume feature.", accents: ["felt horns", "soft spikes", "hood patches"] },
        { noun: "mini pumpkin ranger", role: "trick-or-treat explorer", setup: "Keep movement easy and make the costume recognizable from the sidewalk.", accents: ["glow trim", "leaf patches", "crossbody candy bag"] },
        { noun: "storybook witch", role: "school-ready classic", setup: "Use soft shapes and clean accessories instead of anything sharp or messy.", accents: ["ribbon hat band", "star satchel", "felt brooches"] },
        { noun: "arcade hero", role: "bright game-inspired look", setup: "Use bold color blocks and one oversized emblem so the idea reads instantly.", accents: ["score badges", "pixel cuffs", "cardboard wrist icons"] }
      ],
      couples: [
        { noun: "moon and comet", role: "night sky duo", setup: "Give one person the anchor shape and the other the motion piece so the pair feels dynamic.", accents: ["foil stars", "silver sash", "constellation cuffs"] },
        { noun: "fortune teller and crystal ball", role: "fairground pair", setup: "Build a richer costume for one partner and a cleaner silhouette for the other.", accents: ["velvet scarf", "orb bag", "gold trim"] },
        { noun: "vampire lounge pair", role: "classic dramatic duo", setup: "Focus on strong outer layers and one deep accent color instead of heavy makeup.", accents: ["satin lining", "brooch pin", "slick hair finish"] },
        { noun: "campfire ghost story duo", role: "cozy spooky pair", setup: "Mix warm textures with just enough haunted detail to keep it seasonal.", accents: ["lantern prop", "stitched ghost patch", "plaid layers"] }
      ],
      teens: [
        { noun: "retro arcade rebel", role: "party-ready throwback", setup: "Lean into high-contrast shapes, one prop, and shoes that still feel current.", accents: ["controller badge", "pixel belt", "vinyl visor"] },
        { noun: "comic shadow", role: "graphic costume look", setup: "Use sharp outlines and one signature accent so the costume photographs well.", accents: ["speech bubble prop", "panel cuffs", "bold liner"] },
        { noun: "meteor streak", role: "night-walk statement", setup: "Make the look bright enough for dark sidewalks without losing the dramatic silhouette.", accents: ["reflective stars", "comet sash", "gloss tape"] },
        { noun: "graveyard jogger", role: "casual spooky remix", setup: "Keep the base wearable after Halloween, then layer costume details on top.", accents: ["gauze strips", "bone tape", "ash-tone beanie"] }
      ],
      adults: [
        { noun: "haunted librarian", role: "smart character look", setup: "Build from polished basics, then add one witty supernatural detail.", accents: ["bat bookmark", "stacked rings", "spell-book clutch"] },
        { noun: "vintage ghost portrait", role: "gallery-ready costume", setup: "Use tone-on-tone layers so the costume looks elevated instead of busy.", accents: ["portrait frame", "gray gloves", "heirloom pin"] },
        { noun: "fortune fair headliner", role: "statement host look", setup: "Choose one luxe layer and let the accessories do the theatrical work.", accents: ["velvet scarf", "coin trim", "glass-bead belt"] },
        { noun: "midnight masquerade", role: "party statement", setup: "Keep the mask refined and let tailoring carry the costume instead of props.", accents: ["half mask", "capelet", "metallic lapel chain"] }
      ],
      classroom: [
        { noun: "potion class squad", role: "school-safe group set", setup: "Assign each student or teammate a different harmless potion or ingredient theme.", accents: ["label cards", "ingredient tags", "color aprons"] },
        { noun: "harvest readers club", role: "book week crossover", setup: "Keep everything soft, printable, and easy to remove after a short event.", accents: ["paper badges", "bookmark props", "felt leaves"] },
        { noun: "movie snack lineup", role: "quick group costume", setup: "Use large clear labels so the idea is easy to read from the back of the room.", accents: ["ticket strips", "stripe tees", "menu cards"] },
        { noun: "friendly monster homeroom", role: "bright class theme", setup: "Use a shared shape language and let colors differentiate each person.", accents: ["felt teeth", "monster names", "soft pom horns"] }
      ]
    };

    var vibeLayers = {
      funny: [
        { tone: "with a playful punchline", body: "Push the costume slightly past literal so people get the joke in one glance.", extras: ["pun prop", "witty label", "oversized accessory"] },
        { tone: "with cheerful chaos", body: "Keep the base easy, then add one silly visual detail that makes the whole idea land.", extras: ["googly detail", "bright socks", "speech-bubble sign"] },
        { tone: "with a low-stress comic twist", body: "Let one humorous object carry the punchline so the outfit never feels overloaded.", extras: ["fake receipt prop", "mini signboard", "tiny hat"] }
      ],
      spooky: [
        { tone: "with eerie contrast", body: "Use shadowy layers, strong outlines, and one unsettling detail instead of gore.", extras: ["gauze layer", "moonlit shimmer", "weathered edge"] },
        { tone: "with haunted atmosphere", body: "Make the look feel moody through texture and shape before adding props.", extras: ["smoke-gray accent", "lantern glow", "distressed trim"] },
        { tone: "with midnight drama", body: "Keep the silhouette clean, then let the styling carry the darker Halloween energy.", extras: ["dark cape edge", "silver hardware", "ghosted print"] }
      ],
      cute: [
        { tone: "with soft Halloween charm", body: "Round off the shapes and use approachable details so the costume feels warm and inviting.", extras: ["soft ear headband", "ribbon tie", "rounded bag"] },
        { tone: "with photo-friendly sweetness", body: "Use gentle layering and an easy smile factor so the look feels polished without effort.", extras: ["pastel accent", "heart patch", "mini charm"] },
        { tone: "with cozy seasonal energy", body: "Make it feel autumnal first, then costume-coded second.", extras: ["knit texture", "soft cuff", "warm scarf"] }
      ],
      classic: [
        { tone: "with timeless Halloween cues", body: "Stay close to recognizable costume language and make the finish feel neat.", extras: ["clean cape line", "felt hat band", "simple gloves"] },
        { tone: "with old-school costume logic", body: "Use two or three iconic elements so the look reads instantly and never feels busy.", extras: ["crest pin", "lantern bag", "simple collar"] },
        { tone: "with familiar seasonal appeal", body: "Lean on shapes and accessories people already associate with Halloween.", extras: ["orange trim", "black boots", "classic prop"] }
      ],
      creative: [
        { tone: "with an artful build", body: "Layer texture, shape, and one surprising material so the costume feels designed.", extras: ["paper-moon prop", "painted cuff", "layered sash"] },
        { tone: "with a made-it-yourself edge", body: "Let the costume show some craft so it feels more original than store-bought.", extras: ["hand-lettered sign", "stitched patch", "cutout emblem"] },
        { tone: "with visual storytelling", body: "Make each accessory feel like part of the character instead of random decoration.", extras: ["story card", "symbol charm", "scene prop"] }
      ],
      pop: [
        { tone: "with pop-culture clarity", body: "Use one strong reference point and keep the rest of the costume readable from far away.", extras: ["icon badge", "theme prop", "graphic layer"] },
        { tone: "with bright, current energy", body: "Let the costume feel punchy and recognizable without chasing a single exact character.", extras: ["bold paneling", "logo-style patch", "color-pop sleeve"] },
        { tone: "with fandom-friendly styling", body: "Keep the reference flexible so the look still works even if people read it a little differently.", extras: ["signature color block", "prop cue", "matching shoes"] }
      ]
    };

    var effortMap = {
      "last-minute": {
        title: "last-minute",
        build: "Start with basics most people already own and add only one costume anchor plus one fast prop.",
        materials: ["black basics", "paper cutouts", "safety pins", "face stickers", "simple tote"],
        time: "10 to 20 minutes"
      },
      easy: {
        title: "easy-build",
        build: "Use one key clothing layer, one accessory zone, and one prop so the costume stays simple but finished.",
        materials: ["felt shapes", "fabric tape", "headband base", "scarf or cape", "printed label"],
        time: "20 to 40 minutes"
      },
      medium: {
        title: "medium-effort",
        build: "Add coordinated layers, cleaner finishes, and a prop that makes the story more obvious.",
        materials: ["paint pen details", "stitched patches", "trim ribbon", "structured prop", "matching shoes"],
        time: "45 to 90 minutes"
      },
      statement: {
        title: "statement look",
        build: "Give the costume a strong silhouette, one hero accessory, and a more deliberate color story.",
        materials: ["tailored outer layer", "showpiece prop", "textured trim", "metallic accents", "styled footwear"],
        time: "90+ minutes"
      }
    };

    var weatherMap = {
      warm: {
        line: "Make the base layer warm enough for porch stops, sidewalks, and waiting outside.",
        pieces: ["thermal base", "hood or hat", "warm socks", "coat-friendly shape"]
      },
      indoor: {
        line: "Keep the costume breathable and easy to remove if the event moves between rooms.",
        pieces: ["lightweight layer", "easy bag carry", "shorter prop", "party-friendly shoes"]
      },
      walking: {
        line: "Prioritize visibility, comfort, and stride so the costume still works after a long neighborhood loop.",
        pieces: ["reflective accent", "crossbody bag", "stable shoes", "hands-free prop"]
      },
      mild: {
        line: "Use flexible layers so the costume still feels right from daylight photos to evening events.",
        pieces: ["light jacket option", "midweight base", "easy add-on scarf", "photo-ready outer layer"]
      }
    };

    var safetyMap = {
      "school-safe": {
        line: "Keep it classroom-friendly with soft shapes, clear visibility, and no sharp or messy details.",
        pieces: ["soft edges", "non-scary face option", "teacher-friendly prop", "easy sit-down fit"]
      },
      "no-makeup": {
        line: "Let clothing and accessories carry the costume so nothing depends on face paint.",
        pieces: ["statement headpiece", "texture contrast", "strong silhouette", "clean neckline detail"]
      },
      "allergy-safe": {
        line: "Skip food-touch props and glittery loose materials so the costume stays low-contact and simple.",
        pieces: ["sealed labels", "fabric-only trim", "non-shedding pieces", "easy wipe-clean prop"]
      },
      budget: {
        line: "Reuse everyday basics and focus spending on one visible upgrade instead of a full costume haul.",
        pieces: ["closet-first base", "dollar-store prop", "printable label", "reusable accessory"]
      },
      photo: {
        line: "Choose one feature that reads clearly in photos and another that adds texture up close.",
        pieces: ["face-framing detail", "contrast layer", "camera-friendly prop", "defined waist or shoulder line"]
      }
    };

    var colorMap = {
      "orange-black": {
        line: "Anchor the palette in orange and black so it reads instantly as Halloween.",
        accents: ["orange cuff", "black boots", "pumpkin-toned trim", "charcoal base"]
      },
      moonlight: {
        line: "Use charcoal, silver, and soft white for a cooler night-sky feel.",
        accents: ["silver trim", "pearl gray layer", "midnight base", "star hardware"]
      },
      forest: {
        line: "Lean into moss, evergreen, and weathered neutrals for an autumn-woods direction.",
        accents: ["olive scarf", "leaf patch", "wood-tone prop", "mossy trim"]
      },
      candy: {
        line: "Use brighter contrast so the costume feels punchier and more playful.",
        accents: ["bubblegum accent", "striped socks", "bright labels", "glossy prop finish"]
      },
      vintage: {
        line: "Stay in softer neutrals and muted fall tones for a more editorial Halloween look.",
        accents: ["cream collar", "aged ribbon", "tobacco brown accent", "soft brass detail"]
      }
    };

    var fallbackIdeas = [
      {
        title: "Cozy scarecrow remix",
        summary: "Start with flannel, denim, and a soft straw hat so the look stays easy to wear while still feeling seasonal.",
        body: "This fallback keeps the silhouette simple and works well for families, classrooms, and neighborhood events.",
        pieces: ["felt patches", "soft scarf", "warm shoes", "small candy bag"]
      },
      {
        title: "Quick black cat setup",
        summary: "Use black basics, add soft ears and a tail clip, and let one small prop make the costume feel finished.",
        body: "This is the fastest backup when you want something readable, warm, and low-prep.",
        pieces: ["ear headband", "tail clip", "dark sneakers", "mini lantern"]
      },
      {
        title: "Family pumpkin lineup",
        summary: "Mix orange layers, green details, and one leaf accent per person for a classic group answer.",
        body: "It scales well from two people to a whole group and is easy to photograph.",
        pieces: ["green beanie", "leaf collar", "pumpkin sign", "crossbody candy tote"]
      }
    ];

    var totalIdeas = Object.keys(conceptBlocks).reduce(function (sum, key) {
      return sum + conceptBlocks[key].length;
    }, 0) * 3 * 4 * 4 * 5 * 5;

    function sample(list) {
      return list[Math.floor(Math.random() * list.length)];
    }

    function clearTimers() {
      if (typingTimer) {
        clearTimeout(typingTimer);
        typingTimer = null;
      }
      if (statusTimer) {
        clearTimeout(statusTimer);
        statusTimer = null;
      }
    }

    function readSelection() {
      return {
        audience: form.elements.audience.value,
        style: form.elements.style.value,
        effort: form.elements.effort.value,
        weather: form.elements.weather.value,
        safety: form.elements.safety.value,
        color: form.elements.color.value
      };
    }

    function uniqueParts(list, limit) {
      var seen = Object.create(null);
      var out = [];
      list.forEach(function (item) {
        if (!item || seen[item]) {
          return;
        }
        seen[item] = true;
        out.push(item);
      });
      return out.slice(0, limit);
    }

    function renderTags(selection) {
      tags.innerHTML = "";
      ["audience", "style", "effort", "weather"].forEach(function (key, index) {
        var span = document.createElement("span");
        span.className = index === 0 ? "pill orange" : "pill";
        span.textContent = labelMap[key][selection[key]];
        tags.appendChild(span);
      });
    }

    function renderPieces(list) {
      pieces.innerHTML = "";
      list.forEach(function (item) {
        var chip = document.createElement("span");
        chip.className = "result-chip";
        chip.textContent = item;
        pieces.appendChild(chip);
      });
    }

    function typeText(node, text, speed, done) {
      var index = 0;
      node.textContent = "";
      function step() {
        node.textContent = text.slice(0, index);
        if (index < text.length) {
          index += 1;
          typingTimer = window.setTimeout(step, speed);
        } else if (done) {
          done();
        }
      }
      step();
    }

    function setThinkingState(selection) {
      clearTimers();
      card.classList.add("is-thinking");
      fallbackNote.hidden = true;
      status.textContent = "Scanning " + totalIdeas + "+ local Halloween combinations for " + labelMap.audience[selection.audience].toLowerCase() + " matches...";
      output.textContent = "Building your costume direction...";
      details.textContent = "Balancing vibe, effort, weather, and safety so the answer feels tailored.";
      body.textContent = "Generating a named concept, a build path, and quick styling notes.";
      renderPieces(["Matching audience profile", "Checking effort fit", "Filtering by weather", "Prioritizing readable details"]);
      renderTags(selection);
    }

    function buildIdea(selection) {
      var concept = sample(conceptBlocks[selection.audience]);
      var vibe = sample(vibeLayers[selection.style]);
      var effort = effortMap[selection.effort];
      var weather = weatherMap[selection.weather];
      var safety = safetyMap[selection.safety];
      var color = colorMap[selection.color];
      var title = labelMap.style[selection.style] + " " + concept.noun + " " + directionMap[selection.audience];
      var summary = "Try a " + title.toLowerCase() + " built as a " + concept.role + " " + vibe.tone + ".";
      var bodyText = concept.setup + " " + vibe.body + " " + effort.build + " " + weather.line + " " + safety.line + " " + color.line;
      var partPool = uniqueParts(
        concept.accents
          .concat(vibe.extras)
          .concat(effort.materials)
          .concat(weather.pieces)
          .concat(safety.pieces)
          .concat(color.accents),
        4
      );

      return {
        id: [
          selection.audience,
          selection.style,
          selection.effort,
          selection.weather,
          selection.safety,
          selection.color,
          concept.noun,
          vibe.tone
        ].join("|"),
        title: title,
        summary: summary,
        body: bodyText,
        pieces: partPool,
        fallback: false
      };
    }

    function buildFallback(selection) {
      var fallback = sample(fallbackIdeas);
      return {
        id: "fallback|" + selection.audience + "|" + fallback.title,
        title: fallback.title,
        summary: fallback.summary,
        body: fallback.body + " This fallback is broad on purpose, but it still respects your " + labelMap.effort[selection.effort].toLowerCase() + " and " + labelMap.weather[selection.weather].toLowerCase() + " filters.",
        pieces: fallback.pieces,
        fallback: true
      };
    }

    function findFreshIdea(selection) {
      var attempts = 18;
      var pick = null;
      while (attempts > 0) {
        pick = buildIdea(selection);
        if (ideaHistory.indexOf(pick.id) === -1) {
          return pick;
        }
        attempts -= 1;
      }
      return pick;
    }

    function rememberIdea(id) {
      ideaHistory.push(id);
      if (ideaHistory.length > 36) {
        ideaHistory.shift();
      }
    }

    function animateResult(result, selection) {
      renderTags(selection);
      renderPieces(result.pieces);
      fallbackNote.hidden = !result.fallback;
      status.textContent = "Composing an answer that matches " + labelMap.style[selection.style].toLowerCase() + ", " + labelMap.effort[selection.effort].toLowerCase() + ", and " + labelMap.weather[selection.weather].toLowerCase() + ".";
      output.textContent = result.title;
      details.textContent = "";
      body.textContent = "";
      card.classList.add("is-thinking");

      statusTimer = window.setTimeout(function () {
        typeText(details, result.summary, 18, function () {
          status.textContent = "Adding build notes and finishing details...";
          typeText(body, result.body, 9, function () {
            card.classList.remove("is-thinking");
            status.textContent = "Generated from " + totalIdeas + "+ local combinations. Use Another one to explore a different direction.";
          });
        });
      }, 320);
    }

    function generate() {
      var selection = readSelection();
      setThinkingState(selection);

      statusTimer = window.setTimeout(function () {
        var result = findFreshIdea(selection);
        if (!result) {
          result = buildFallback(selection);
        }
        if (!result || !result.title) {
          result = buildFallback(selection);
        }
        rememberIdea(result.id);
        animateResult(result, selection);
      }, 760);
    }

    button.addEventListener("click", function () {
      generate();
    });

    refresh.addEventListener("click", function () {
      generate();
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      generate();
    });
  }

  function initTrickOrTreatLookup() {
    var form = document.querySelector("[data-trick-form]");
    var result = document.querySelector("[data-trick-result]");
    if (!form || !result) {
      return;
    }
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var city = (form.querySelector("input") || {}).value || "your area";
      result.textContent = "Check " + city.trim() + "'s city website, police department page, school district notices, or neighborhood association for official trick-or-treat hours. Most communities publish times in October.";
    });
  }

  function initMonthConversion() {
    var target = halloweenTarget(new Date());
    var now = new Date();
    var months = Math.max(0, (target.getFullYear() - now.getFullYear()) * 12 + target.getMonth() - now.getMonth());
    setText("[data-months-until-halloween]", String(months));
  }

  initTheme();
  initPrint();
  initCostumeGenerator();
  initTrickOrTreatLookup();
  initMonthConversion();
})();
