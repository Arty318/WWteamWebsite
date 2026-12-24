/* ==========================================================================
   tags.js — готовые теги в редакторе новости
   Кнопки-подсказки подставляют тег в поле, при этом в поле можно вписать
   и свой тег. Активная кнопка подсвечивается, только если текст совпал.
   ========================================================================== */

(function () {
  "use strict";

  var input = document.getElementById("tag");
  var chips = document.querySelectorAll("[data-tag]");
  if (!input || !chips.length) return;

  var sync = function () {
    var value = input.value.trim();
    chips.forEach(function (chip) {
      var active = chip.getAttribute("data-tag") === value;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", active ? "true" : "false");
    });
  };

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      input.value = chip.getAttribute("data-tag") || "";
      sync();
      input.focus();
    });
  });

  input.addEventListener("input", sync);
  sync();
})();
