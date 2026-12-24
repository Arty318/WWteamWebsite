/* ==========================================================================
   preview.js — предпросмотр карточки новости в админке
   Показывает карточку так, как она выглядит на сайте:
   «Главная» — узкая карточка в блоке новостей,
   «Все новости» — широкая карточка в списке новостей.
   Фото листаются стрелками и точками, первое фото — обложка.
   ========================================================================== */

(function () {
  "use strict";

  var openButton = document.querySelector("[data-pf-open]");
  var modal = document.getElementById("pf");
  if (!openButton || !modal) return;

  var box = modal.querySelector("[data-pf-box]");
  var pane = modal.querySelector("[data-pf-pane]");
  var caption = modal.querySelector("[data-pf-caption]");
  var tabs = modal.querySelectorAll("[data-pf-tab]");
  var closeButtons = modal.querySelectorAll("[data-pf-close]");
  if (!box || !pane || !caption) return;

  var activeTab = "home";
  var slideIndex = 0;

  var MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня",
                "июля", "августа", "сентября", "октября", "ноября", "декабря"];

  var EXCERPT_LIMIT = 160;

  var ICONS = {
    "График": "M7 3v3M17 3v3M4 9h16M5 7h14a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z",
    "Советы": "M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.4 10.9c.6.4 1 1.1 1 1.8V17h4.8v-1.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3Z",
    "Сервис": "M14.5 6.5a3 3 0 1 0-4.9 2.3L4 14.4V18h3.6l5.6-5.6a3 3 0 0 0 1.3-5.9Z",
    "Акции": "M4 12 12 4h8v8l-8 8-8-8Zm11-3h.01"
  };

  var field = function (id) {
    var node = document.getElementById(id);
    return node ? String(node.value || "") : "";
  };

  var formatDate = function (iso) {
    var parts = String(iso || "").split("-");
    if (parts.length !== 3) return iso || "";
    var day = parseInt(parts[2], 10);
    var month = parseInt(parts[1], 10) - 1;
    if (isNaN(day) || month < 0 || month > 11) return iso;
    return day + " " + MONTHS[month] + " " + parts[0];
  };

  var excerptText = function (subtitle, text) {
    var value = String(subtitle || text || "").replace(/\s+/g, " ").trim();
    if (value.length <= EXCERPT_LIMIT) return value;
    return value.slice(0, EXCERPT_LIMIT).replace(/\s+\S*$/, "") + "…";
  };

  var makeIcon = function (tag) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "news-card__icon");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.6");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");

    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", ICONS[tag] || ICONS["Советы"]);
    svg.appendChild(path);
    return svg;
  };

  var currentImages = function () {
    var list = [];
    document.querySelectorAll("[data-photo-grid] [data-photo-item] img").forEach(function (img) {
      var src = img.getAttribute("src");
      if (src) list.push(src);
    });
    return list;
  };

  var contextTitle = function (context) {
    return context === "news"
      ? "Карточка в разделе «Все новости»"
      : "Карточка в блоке «Новости» на главной";
  };

  var updateCaption = function (index, count) {
    var parts = [contextTitle(activeTab)];
    if (count) {
      parts.push("фото " + (index + 1) + " из " + count);
      if (index === 0) parts.push("обложка");
    } else {
      parts.push("без фото");
    }
    caption.textContent = parts.join(" · ");
  };

  var buildCard = function (data) {
    var card = document.createElement("article");
    card.className = "news-card";

    var media = document.createElement("div");
    media.className = "news-card__media" + (data.images.length ? "" : " news-card__media--empty");

    if (data.images.length) {
      var track = document.createElement("div");
      track.className = "news-card__track";
      data.images.forEach(function (src) {
        var img = document.createElement("img");
        img.className = "news-card__photo";
        img.src = src;
        img.alt = "";
        track.appendChild(img);
      });

      if (data.images.length === 1) {
        media.appendChild(track);
      } else {
        var slides = document.createElement("div");
        slides.className = "news-card__slides";
        var dots = document.createElement("div");
        dots.className = "news-card__dots";
        var dotNodes = [];
        var current = data.index;

        var paint = function () {
          track.style.transform = "translateX(-" + current * 100 + "%)";
          dotNodes.forEach(function (dot, i) {
            dot.classList.toggle("is-active", i === current);
            dot.setAttribute("aria-current", i === current ? "true" : "false");
            dot.setAttribute("aria-label", "Фото " + (i + 1));
          });
          slideIndex = current;
          updateCaption(current, data.images.length);
        };

        var go = function (next) {
          var count = data.images.length;
          current = (next + count) % count;
          paint();
        };

        var prev = document.createElement("button");
        prev.type = "button";
        prev.className = "news-card__nav news-card__nav--prev";
        prev.setAttribute("aria-label", "Предыдущее фото");
        prev.textContent = "‹";
        prev.addEventListener("click", function () { go(current - 1); });

        var next = document.createElement("button");
        next.type = "button";
        next.className = "news-card__nav news-card__nav--next";
        next.setAttribute("aria-label", "Следующее фото");
        next.textContent = "›";
        next.addEventListener("click", function () { go(current + 1); });

        data.images.forEach(function (_, i) {
          var dot = document.createElement("button");
          dot.type = "button";
          dot.className = "news-card__dot";
          dot.setAttribute("aria-label", "Фото " + (i + 1));
          dot.addEventListener("click", function () { go(i); });
          dots.appendChild(dot);
          dotNodes.push(dot);
        });

        slides.appendChild(track);
        slides.appendChild(prev);
        slides.appendChild(next);
        slides.appendChild(dots);
        media.appendChild(slides);
        paint();
      }
    } else {
      media.appendChild(makeIcon(data.tag));
    }

    var tag = document.createElement("span");
    tag.className = "news-card__tag";
    tag.textContent = data.tag;
    media.appendChild(tag);
    card.appendChild(media);

    var body = document.createElement("div");
    body.className = "news-card__body";

    var date = document.createElement("p");
    date.className = "news-card__date";
    date.textContent = data.date;
    body.appendChild(date);

    var title = document.createElement("h3");
    title.className = "news-card__title";
    title.textContent = data.title;
    body.appendChild(title);

    var text = document.createElement("p");
    text.className = "news-card__text";
    text.textContent = data.excerpt;
    body.appendChild(text);

    var link = document.createElement("span");
    link.className = "news-card__link";
    link.textContent = "Читать →";
    body.appendChild(link);

    card.appendChild(body);
    return card;
  };

  var render = function () {
    var images = currentImages();
    if (!images.length) {
      slideIndex = 0;
    } else {
      slideIndex = ((slideIndex % images.length) + images.length) % images.length;
    }

    var data = {
      title: field("title") || "Заголовок новости",
      tag: field("tag") || "Сервис",
      date: formatDate(field("date")),
      excerpt: excerptText(field("subtitle"), field("text")) || "Текст новости появится здесь",
      images: images,
      index: slideIndex
    };

    box.setAttribute("data-context", activeTab);
    pane.setAttribute("data-context", activeTab);
    pane.setAttribute("aria-labelledby", activeTab === "news" ? "pf-tab-news" : "pf-tab-home");
    pane.innerHTML = "";
    pane.appendChild(buildCard(data));
    updateCaption(slideIndex, images.length);
  };

  var showTab = function (name) {
    activeTab = name === "news" ? "news" : "home";
    tabs.forEach(function (tab) {
      var on = tab.getAttribute("data-pf-tab") === activeTab;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", on ? "true" : "false");
    });
    render();
  };

  var close = function () {
    modal.hidden = true;
  };

  openButton.addEventListener("click", function () {
    activeTab = "home";
    slideIndex = 0;
    tabs.forEach(function (tab) {
      var on = tab.getAttribute("data-pf-tab") === "home";
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", on ? "true" : "false");
    });
    render();
    modal.hidden = false;
  });

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      showTab(tab.getAttribute("data-pf-tab") || "home");
    });
  });

  closeButtons.forEach(function (button) {
    button.addEventListener("click", close);
  });

  modal.addEventListener("click", function (event) {
    if (event.target === modal) close();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !modal.hidden) close();
  });
})();
