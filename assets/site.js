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
    var button = document.querySelector("[data-costume-generate]");
    var output = document.querySelector("[data-costume-output]");
    if (!button || !output) {
      return;
    }
    var ideas = [
      "Glow-in-the-dark skeleton with warm layers and face paint.",
      "Classic witch with a soft hat, black basics, and a small candy bag.",
      "Pumpkin patch family set with orange tops and green accessories.",
      "Friendly vampire with a cape, white shirt, and no sharp props.",
      "Movie night ghost using a white poncho, sneakers, and a lantern.",
      "Last-minute black cat with ears, eyeliner whiskers, and a tail.",
      "School-safe scarecrow with flannel, soft patches, and a straw hat.",
      "Couples costume: moon and star with metallic paper accessories."
    ];
    button.addEventListener("click", function () {
      var idea = ideas[Math.floor(Math.random() * ideas.length)];
      output.textContent = idea;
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
