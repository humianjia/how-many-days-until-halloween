(function () {
  var MS_DAY = 24 * 60 * 60 * 1000;
  var monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var weekdayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function startOfLocalDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function addDays(date, days) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  }

  function nthWeekday(year, monthIndex, weekday, nth) {
    var date = new Date(year, monthIndex, 1);
    var offset = (weekday - date.getDay() + 7) % 7;
    return new Date(year, monthIndex, 1 + offset + (nth - 1) * 7);
  }

  function easterDate(year) {
    var a = year % 19;
    var b = Math.floor(year / 100);
    var c = year % 100;
    var d = Math.floor(b / 4);
    var e = b % 4;
    var f = Math.floor((b + 8) / 25);
    var g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30;
    var i = Math.floor(c / 4);
    var k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7;
    var m = Math.floor((a + 11 * h + 22 * l) / 451);
    var month = Math.floor((h + l - 7 * m + 114) / 31);
    var day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(year, month - 1, day);
  }

  function dateForYear(config, year) {
    if (config.type === "thanksgiving") {
      return nthWeekday(year, 10, 4, 4);
    }
    if (config.type === "blackFriday") {
      return addDays(nthWeekday(year, 10, 4, 4), 1);
    }
    if (config.type === "mothersDay") {
      return nthWeekday(year, 4, 0, 2);
    }
    if (config.type === "easter") {
      return easterDate(year);
    }
    return new Date(year, config.month - 1, config.day);
  }

  function nextTarget(now, config) {
    var year = now.getFullYear();
    var target = dateForYear(config, year);
    if (startOfLocalDay(now) > startOfLocalDay(target)) {
      target = dateForYear(config, year + 1);
    }
    return target;
  }

  function formatLongDate(date) {
    return weekdayNames[date.getDay()] + ", " + monthNames[date.getMonth()] + " " + date.getDate() + ", " + date.getFullYear();
  }

  function formatShortDate(date) {
    return monthNames[date.getMonth()] + " " + date.getDate() + ", " + date.getFullYear();
  }

  function setText(selector, value) {
    document.querySelectorAll(selector).forEach(function (node) {
      node.textContent = value;
    });
  }

  function update(config) {
    var now = new Date();
    var target = nextTarget(now, config);
    var days = Math.max(0, Math.round((startOfLocalDay(target) - startOfLocalDay(now)) / MS_DAY));
    var countdownMs = Math.max(0, target.getTime() - now.getTime());
    var hours = Math.floor((countdownMs % MS_DAY) / (60 * 60 * 1000));
    var minutes = Math.floor((countdownMs % (60 * 60 * 1000)) / (60 * 1000));
    var seconds = Math.floor((countdownMs % (60 * 1000)) / 1000);
    var weeks = Math.floor(days / 7);
    var extraDays = days % 7;
    var months = Math.max(0, (target.getFullYear() - now.getFullYear()) * 12 + target.getMonth() - now.getMonth() - (now.getDate() > target.getDate() ? 1 : 0));
    var weekSummary = days === 0 ? config.name + " is today" : weeks + " weeks" + (extraDays ? " and " + extraDays + " days" : "") + " left";
    var longDate = formatLongDate(target);

    setText("[data-days]", days);
    setText("[data-weeks-number]", weeks);
    setText("[data-months-number]", months);
    setText("[data-extra-days]", extraDays);
    setText("[data-hours]", pad(hours));
    setText("[data-minutes]", pad(minutes));
    setText("[data-seconds]", pad(seconds));
    setText("[data-target-long]", longDate);
    setText("[data-target-short]", formatShortDate(target));
    setText("[data-target-weekday]", weekdayNames[target.getDay()]);
    setText("[data-week-summary]", weekSummary);
    setText("[data-weeks]", weeks + " weeks" + (extraDays ? ", " + extraDays + " days" : ""));
    setText("[data-faq-days]", config.name + " " + target.getFullYear() + " is " + longDate + ". There are " + days + " days left based on your local date.");
    setText("[data-faq-weeks]", "There are about " + weekSummary + " until " + config.name + " " + target.getFullYear() + ".");
    setText("[data-faq-weekday]", config.name + " " + target.getFullYear() + " falls on " + weekdayNames[target.getDay()] + ".");
    return target;
  }

  function downloadCalendar(config, target) {
    var year = target.getFullYear();
    var start = String(year) + pad(target.getMonth() + 1) + pad(target.getDate());
    var endDate = addDays(target, 1);
    var end = String(endDate.getFullYear()) + pad(endDate.getMonth() + 1) + pad(endDate.getDate());
    var ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Days Until//Countdown//EN",
      "BEGIN:VEVENT",
      "UID:" + config.slug + "-" + year + "@daysuntil.local",
      "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z",
      "DTSTART;VALUE=DATE:" + start,
      "DTEND;VALUE=DATE:" + end,
      "SUMMARY:" + config.name,
      "DESCRIPTION:Countdown from Days Until.",
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
    var blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    var link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = config.slug + "-" + year + ".ics";
    document.body.appendChild(link);
    link.click();
    URL.revokeObjectURL(link.href);
    link.remove();
  }

  function bind(config, targetGetter) {
    var calendarButton = document.querySelector("[data-calendar-button]");
    if (calendarButton) {
      calendarButton.addEventListener("click", function () {
        downloadCalendar(config, targetGetter());
      });
    }

    var shareButton = document.querySelector("[data-share-button]");
    if (shareButton) {
      shareButton.addEventListener("click", function () {
        var title = document.title;
        var text = "See the live countdown to " + config.name + ".";
        if (navigator.share) {
          navigator.share({ title: title, text: text, url: window.location.href }).catch(function () {});
          return;
        }
        if (navigator.clipboard) {
          navigator.clipboard.writeText(window.location.href).then(function () {
            var old = shareButton.innerHTML;
            shareButton.textContent = "Link copied";
            window.setTimeout(function () {
              shareButton.innerHTML = old;
            }, 1600);
          });
        }
      });
    }
  }

  var config = window.CountdownConfig;
  if (!config) {
    return;
  }
  var currentTarget = update(config);
  bind(config, function () {
    return currentTarget;
  });
  window.setInterval(function () {
    currentTarget = update(config);
  }, 1000);
})();
