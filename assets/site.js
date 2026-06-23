(function () {
  var STORAGE_KEYS = {
    theme: "daysUntilTheme",
    filters: "halloweenCostumeFilters",
    saved: "halloweenSavedIdeas",
    tracker: "halloweenPrepTracker"
  };

  function setText(selector, value) {
    document.querySelectorAll(selector).forEach(function (node) {
      node.textContent = value;
    });
  }

  function readStorage(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {}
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
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch (error) {}
  }

  function initTheme() {
    var saved = "spooky";
    try {
      saved = localStorage.getItem(STORAGE_KEYS.theme) || "spooky";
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
    var status = document.querySelector("[data-costume-status]");
    var count = document.querySelector("[data-costume-count]");
    var tags = document.querySelector("[data-costume-tags]");
    var fallbackNote = document.querySelector("[data-costume-fallback]");
    var resultsRoot = document.querySelector("[data-costume-results]");
    var savedList = document.querySelector("[data-saved-list]");
    if (!form || !button || !refresh || !status || !count || !tags || !fallbackNote || !resultsRoot || !savedList) {
      return;
    }

    var resultSlots = Array.prototype.slice.call(resultsRoot.querySelectorAll(".result-slot"));
    var presetButtons = Array.prototype.slice.call(document.querySelectorAll("[data-costume-preset]"));
    var savedPanel = document.getElementById("saved-ideas");
    var typingTimers = [];
    var statusTimer = null;
    var ideaHistory = [];
    var currentResults = [];

    var defaultFilters = {
      audience: "family",
      style: "funny",
      effort: "easy",
      weather: "warm",
      safety: "school-safe",
      color: "orange-black"
    };

    var presetMap = {
      "kids-spooky": {
        audience: "kids",
        style: "spooky",
        effort: "easy",
        weather: "walking",
        safety: "school-safe",
        color: "moonlight"
      },
      "family-warm": {
        audience: "family",
        style: "cute",
        effort: "easy",
        weather: "warm",
        safety: "photo",
        color: "orange-black"
      },
      "last-minute": {
        audience: "adults",
        style: "funny",
        effort: "last-minute",
        weather: "mild",
        safety: "budget",
        color: "orange-black"
      },
      "school-safe": {
        audience: "classroom",
        style: "cute",
        effort: "easy",
        weather: "indoor",
        safety: "school-safe",
        color: "candy"
      },
      "couples-photo": {
        audience: "couples",
        style: "creative",
        effort: "medium",
        weather: "mild",
        safety: "photo",
        color: "moonlight"
      }
    };

    var slotConfigs = [
      { label: "Best match", effortOverride: null, styleShift: null, note: "Strongest fit for your current filters." },
      { label: "Lower effort", effortOverride: "easy", styleShift: null, note: "Simpler setup with fewer moving parts." },
      { label: "More creative", effortOverride: "medium", styleShift: "creative", note: "More visual styling and a stronger prop story." }
    ];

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
        materials: ["black basics", "paper cutouts", "safety pins", "face stickers", "simple tote"]
      },
      easy: {
        title: "easy-build",
        build: "Use one key clothing layer, one accessory zone, and one prop so the costume stays simple but finished.",
        materials: ["felt shapes", "fabric tape", "headband base", "scarf or cape", "printed label"]
      },
      medium: {
        title: "medium-effort",
        build: "Add coordinated layers, cleaner finishes, and a prop that makes the story more obvious.",
        materials: ["paint pen details", "stitched patches", "trim ribbon", "structured prop", "matching shoes"]
      },
      statement: {
        title: "statement look",
        build: "Give the costume a strong silhouette, one hero accessory, and a more deliberate color story.",
        materials: ["tailored outer layer", "showpiece prop", "textured trim", "metallic accents", "styled footwear"]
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

    var totalIdeas = Object.keys(conceptBlocks).reduce(function (sum, key) {
      return sum + conceptBlocks[key].length;
    }, 0) * 3 * 4 * 4 * 5 * 5;

    function sample(list) {
      return list[Math.floor(Math.random() * list.length)];
    }

    function clearTimers() {
      typingTimers.forEach(function (id) {
        clearTimeout(id);
      });
      typingTimers = [];
      if (statusTimer) {
        clearTimeout(statusTimer);
        statusTimer = null;
      }
    }

    function saveFilters(selection) {
      writeStorage(STORAGE_KEYS.filters, selection);
    }

    function loadFilters() {
      return readStorage(STORAGE_KEYS.filters, defaultFilters);
    }

    function saveIdeas(ideas) {
      writeStorage(STORAGE_KEYS.saved, ideas);
    }

    function loadIdeas() {
      return readStorage(STORAGE_KEYS.saved, []);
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

    function applySelection(selection) {
      Object.keys(defaultFilters).forEach(function (key) {
        if (selection[key] && form.elements[key]) {
          form.elements[key].value = selection[key];
        }
      });
      saveFilters(readSelection());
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

    function renderTags(selection) {
      tags.innerHTML = "";
      ["audience", "style", "effort", "weather"].forEach(function (key, index) {
        var span = document.createElement("span");
        span.className = index === 0 ? "pill orange" : "pill";
        span.textContent = labelMap[key][selection[key]];
        tags.appendChild(span);
      });
    }

    function typeText(node, text, speed, done) {
      var index = 0;
      node.textContent = "";
      function step() {
        node.textContent = text.slice(0, index);
        if (index < text.length) {
          index += 1;
          typingTimers.push(window.setTimeout(step, speed));
        } else if (done) {
          done();
        }
      }
      step();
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
      var body = concept.setup + " " + vibe.body + " " + effort.build + " " + weather.line + " " + safety.line + " " + color.line;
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
        body: body,
        pieces: uniqueParts(
          concept.accents
            .concat(vibe.extras)
            .concat(effort.materials)
            .concat(weather.pieces)
            .concat(safety.pieces)
            .concat(color.accents),
          4
        ),
        selection: selection
      };
    }

    function buildVariantSelection(baseSelection, config) {
      var variant = {
        audience: baseSelection.audience,
        style: config.styleShift || baseSelection.style,
        effort: config.effortOverride || baseSelection.effort,
        weather: baseSelection.weather,
        safety: baseSelection.safety,
        color: baseSelection.color
      };
      if (config.effortOverride === "easy" && baseSelection.effort === "last-minute") {
        variant.effort = "last-minute";
      }
      if (config.styleShift === "creative" && baseSelection.style === "creative") {
        variant.style = "creative";
      }
      return variant;
    }

    function findFreshIdea(selection, slotKey) {
      var attempts = 16;
      var pick = null;
      while (attempts > 0) {
        pick = buildIdea(selection);
        if (ideaHistory.indexOf(slotKey + "|" + pick.id) === -1) {
          return pick;
        }
        attempts -= 1;
      }
      return pick;
    }

    function rememberSet(results) {
      results.forEach(function (entry) {
        ideaHistory.push(entry.slotKey + "|" + entry.idea.id);
      });
      if (ideaHistory.length > 72) {
        ideaHistory = ideaHistory.slice(ideaHistory.length - 72);
      }
    }

    function updateSavedButtons(savedIdeas) {
      Array.prototype.forEach.call(resultsRoot.querySelectorAll("[data-save-idea]"), function (buttonNode) {
        var ideaId = buttonNode.getAttribute("data-save-idea");
        var exists = savedIdeas.some(function (item) {
          return item.id === ideaId;
        });
        buttonNode.classList.toggle("is-saved", exists);
        buttonNode.textContent = exists ? "Saved" : "Save";
      });
    }

    function renderSavedIdeas() {
      var savedIdeas = loadIdeas();
      savedList.innerHTML = "";
      if (!savedIdeas.length) {
        var empty = document.createElement("p");
        empty.className = "saved-empty";
        empty.textContent = "No saved costume ideas yet.";
        savedList.appendChild(empty);
        updateSavedButtons(savedIdeas);
        return;
      }

      savedIdeas.slice(0, 5).forEach(function (item) {
        var wrap = document.createElement("article");
        wrap.className = "saved-item";
        wrap.innerHTML = "<strong>" + item.title + "</strong><p>" + item.summary + "</p>";
        var actions = document.createElement("div");
        actions.className = "saved-actions";

        var copy = document.createElement("button");
        copy.className = "result-action";
        copy.type = "button";
        copy.textContent = "Copy";
        copy.addEventListener("click", function () {
          copyIdea(item);
        });

        var reopen = document.createElement("button");
        reopen.className = "result-action";
        reopen.type = "button";
        reopen.textContent = "Open";
        reopen.addEventListener("click", function () {
          applySelection(item.selection || defaultFilters);
          status.textContent = "Loaded a saved idea. Generate again to build a fresh set around it.";
          if (savedPanel && typeof savedPanel.open !== "undefined") {
            savedPanel.open = true;
          }
          window.location.hash = "planning-tools";
        });

        var remove = document.createElement("button");
        remove.className = "result-action";
        remove.type = "button";
        remove.textContent = "Remove";
        remove.addEventListener("click", function () {
          var updated = loadIdeas().filter(function (saved) {
            return saved.id !== item.id;
          });
          saveIdeas(updated);
          renderSavedIdeas();
        });

        actions.appendChild(copy);
        actions.appendChild(reopen);
        actions.appendChild(remove);
        wrap.appendChild(actions);
        savedList.appendChild(wrap);
      });

      updateSavedButtons(savedIdeas);
    }

    function copyText(text, buttonNode) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          if (buttonNode) {
            var old = buttonNode.textContent;
            buttonNode.textContent = "Copied";
            window.setTimeout(function () {
              buttonNode.textContent = old;
            }, 1200);
          }
        });
      }
    }

    function copyIdea(idea, buttonNode) {
      var text = idea.title + "\n\n" + idea.summary + "\n" + idea.body + "\n\n" + idea.pieces.join(", ");
      copyText(text, buttonNode);
    }

    function saveIdea(idea) {
      var savedIdeas = loadIdeas();
      var exists = savedIdeas.some(function (item) {
        return item.id === idea.id;
      });
      if (!exists) {
        savedIdeas.unshift(idea);
        saveIdeas(savedIdeas.slice(0, 8));
      }
      renderSavedIdeas();
      if (savedPanel && typeof savedPanel.open !== "undefined") {
        savedPanel.open = true;
      }
      status.textContent = "Saved to your shortlist on this device.";
    }

    function attachCardActions(slotNode, idea, selection) {
      var actions = slotNode.querySelector(".result-actions");
      actions.innerHTML = "";

      var copy = document.createElement("button");
      copy.className = "result-action result-action--ghost";
      copy.type = "button";
      copy.textContent = "Copy";
      copy.addEventListener("click", function () {
        copyIdea(idea, copy);
      });

      var save = document.createElement("button");
      save.className = "result-action result-action--primary";
      save.type = "button";
      save.textContent = "Save";
      save.setAttribute("data-save-idea", idea.id);
      save.addEventListener("click", function () {
        saveIdea(idea);
      });

      var similar = document.createElement("button");
      similar.className = "result-action result-action--secondary";
      similar.type = "button";
      similar.textContent = "Try similar";
      similar.addEventListener("click", function () {
        applySelection(selection);
        generateSet(true, selection);
      });

      actions.appendChild(copy);
      actions.appendChild(save);
      actions.appendChild(similar);
    }

    function renderSlot(slotNode, slotConfig, idea) {
      slotNode.querySelector(".slot-label").textContent = slotConfig.label;
      slotNode.querySelector("strong").textContent = idea.title;
      slotNode.querySelector(".result-card p:not(.result-body)").textContent = idea.summary;
      slotNode.querySelector(".result-body").textContent = idea.body;
      var chipsWrap = slotNode.querySelector(".result-list");
      chipsWrap.innerHTML = "";
      idea.pieces.forEach(function (piece) {
        var chip = document.createElement("span");
        chip.className = "result-chip";
        chip.textContent = piece;
        chipsWrap.appendChild(chip);
      });
      attachCardActions(slotNode, idea, idea.selection);
    }

    function setThinkingState(selection) {
      clearTimers();
      fallbackNote.hidden = true;
      count.textContent = "Preparing 3 matched results out of " + totalIdeas + "+ possible local combinations.";
      status.textContent = "Scanning ideas for " + labelMap.audience[selection.audience].toLowerCase() + ", " + labelMap.style[selection.style].toLowerCase() + ", and " + labelMap.effort[selection.effort].toLowerCase() + " fits...";
      renderTags(selection);
      resultSlots.forEach(function (slotNode, index) {
        var card = slotNode.querySelector(".result-card");
        card.classList.add("is-thinking");
        slotNode.querySelector("strong").textContent = index === 0 ? "Building your best match..." : index === 1 ? "Finding a faster option..." : "Composing a bolder option...";
        slotNode.querySelector(".result-card p:not(.result-body)").textContent = "Matching costume direction to your filters.";
        slotNode.querySelector(".result-body").textContent = "Checking audience, weather, effort, and styling tradeoffs.";
      });
    }

    function animateSlot(slotNode, slotConfig, idea, done) {
      var card = slotNode.querySelector(".result-card");
      var titleNode = slotNode.querySelector("strong");
      var summaryNode = slotNode.querySelector(".result-card p:not(.result-body)");
      var bodyNode = slotNode.querySelector(".result-body");
      titleNode.textContent = idea.title;
      summaryNode.textContent = "";
      bodyNode.textContent = "";
      attachCardActions(slotNode, idea, idea.selection);
      typeText(summaryNode, idea.summary + " " + slotConfig.note, 14, function () {
        typeText(bodyNode, idea.body, 8, function () {
          renderSlot(slotNode, slotConfig, idea);
          card.classList.remove("is-thinking");
          if (done) {
            done();
          }
        });
      });
    }

    function generateSet(useSavedSelection, explicitSelection) {
      var selection = explicitSelection || readSelection();
      saveFilters(selection);
      setThinkingState(selection);
      currentResults = [];
      resultsRoot.scrollIntoView({ block: "nearest", behavior: "smooth" });

      statusTimer = window.setTimeout(function () {
        var built = slotConfigs.map(function (config, index) {
          var variantSelection = buildVariantSelection(selection, config);
          var idea = findFreshIdea(variantSelection, String(index));
          idea.selection = variantSelection;
          return {
            slotKey: String(index),
            config: config,
            idea: idea
          };
        });

        rememberSet(built);
        currentResults = built.map(function (entry) {
          return entry.idea;
        });

        var i = 0;
        function next() {
          if (i >= built.length) {
            renderSavedIdeas();
            status.textContent = "Saved state is active. Copy, save, or generate another set.";
            count.textContent = "Showing 3 options tailored to your current filters.";
            return;
          }
          animateSlot(resultSlots[i], built[i].config, built[i].idea, function () {
            i += 1;
            next();
          });
        }
        next();
      }, 620);
    }

    function initPresets() {
      presetButtons.forEach(function (buttonNode) {
        buttonNode.addEventListener("click", function () {
          var preset = presetMap[buttonNode.getAttribute("data-costume-preset")];
          if (!preset) {
            return;
          }
          applySelection(preset);
          generateSet(true, preset);
        });
      });
    }

    function initTracker() {
      var trackerPanel = document.getElementById("prep-tracker");
      var progressNode = document.querySelector("[data-tracker-progress]");
      var barNode = document.querySelector("[data-tracker-bar]");
      var noteNode = document.querySelector("[data-tracker-note]");
      var checkboxes = Array.prototype.slice.call(document.querySelectorAll("[data-tracker-item]"));
      if (!progressNode || !barNode || !noteNode || !checkboxes.length) {
        return;
      }

      function loadTracker() {
        return readStorage(STORAGE_KEYS.tracker, {
          costume: false,
          candy: false,
          decor: false,
          route: false,
          weather: false,
          camera: false
        });
      }

      function saveTracker(state) {
        writeStorage(STORAGE_KEYS.tracker, state);
      }

      function renderTracker() {
        var state = loadTracker();
        var done = 0;
        checkboxes.forEach(function (checkbox) {
          checkbox.checked = !!state[checkbox.getAttribute("data-tracker-item")];
          if (checkbox.checked) {
            done += 1;
          }
        });
        var total = checkboxes.length;
        progressNode.textContent = done + " / " + total + " done";
        barNode.style.width = (done / total) * 100 + "%";
        if (trackerPanel && typeof trackerPanel.open !== "undefined" && done > 0) {
          trackerPanel.open = true;
        }
        noteNode.textContent = done === total ? "Nice. Your Halloween prep tracker is complete on this device." : done === 0 ? "Your progress is stored locally in this browser." : "Keep going. " + (total - done) + " prep item" + (total - done === 1 ? "" : "s") + " left.";
      }

      checkboxes.forEach(function (checkbox) {
        checkbox.addEventListener("change", function () {
          var state = loadTracker();
          state[checkbox.getAttribute("data-tracker-item")] = checkbox.checked;
          saveTracker(state);
          renderTracker();
        });
      });

      renderTracker();
    }

    Array.prototype.slice.call(form.querySelectorAll("[data-costume-input]")).forEach(function (input) {
      input.addEventListener("change", function () {
        saveFilters(readSelection());
      });
    });

    button.addEventListener("click", function () {
      generateSet(false);
    });

    refresh.addEventListener("click", function () {
      generateSet(false);
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      generateSet(false);
    });

    applySelection(loadFilters());
    renderSavedIdeas();
    initPresets();
    initTracker();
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
