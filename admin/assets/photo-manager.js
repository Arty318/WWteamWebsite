/* ==========================================================================
   photo-manager.js — фото новости в редакторе
   Компактная сетка: фото не растягивают страницу. Первое фото — обложка.
   Порядок меняется стрелками или перетаскиванием, крестик убирает фото.
   В скрытое поле photo_order[] попадает итоговый порядок старых и новых фото.
   ========================================================================== */

(function () {
  "use strict";

  var manager = document.querySelector("[data-photo-manager]");
  var input = document.getElementById("images");
  if (!manager || !input) return;

  var grid = manager.querySelector("[data-photo-grid]");
  var empty = manager.querySelector("[data-photo-empty]");
  var removedBox = manager.querySelector("[data-photo-removed]");
  var orderBox = manager.querySelector("[data-photo-order]");
  if (!grid || !empty || !removedBox || !orderBox) return;

  var max = parseInt(manager.getAttribute("data-max-images"), 10);
  if (!max || max < 1) max = 5;

  var items = [];
  var urls = [];
  var dragIndex = null;

  grid.querySelectorAll("[data-photo-item]").forEach(function (node) {
    var path = node.getAttribute("data-existing");
    if (!path) return;
    items.push({ kind: "existing", path: path, src: "../" + path });
  });

  var fileKey = function (file) {
    return [file.name, file.size, file.lastModified].join(":");
  };

  var revokeUrls = function () {
    urls.forEach(function (url) { URL.revokeObjectURL(url); });
    urls = [];
  };

  var newItems = function () {
    return items.filter(function (item) { return item.kind === "new"; });
  };

  var syncForm = function () {
    var fresh = newItems();

    try {
      var transfer = new DataTransfer();
      fresh.forEach(function (item) { transfer.items.add(item.file); });
      input.files = transfer.files;
    } catch (error) {
      /* Браузер не умеет менять список файлов — оставляем выбор как есть. */
    }

    orderBox.innerHTML = "";
    var freshIndex = 0;
    items.forEach(function (item) {
      var field = document.createElement("input");
      field.type = "hidden";
      field.name = "photo_order[]";
      if (item.kind === "existing") {
        field.value = item.path;
      } else {
        field.value = "new:" + freshIndex;
        freshIndex += 1;
      }
      orderBox.appendChild(field);
    });
  };

  var button = function (action, label, text) {
    var node = document.createElement("button");
    node.type = "button";
    node.setAttribute("data-photo-action", action);
    node.setAttribute("aria-label", label);
    node.title = label;
    node.textContent = text;
    return node;
  };

  var render = function () {
    revokeUrls();
    grid.innerHTML = "";

    items.forEach(function (item, index) {
      var tile = document.createElement("div");
      tile.className = "photo-item";
      tile.setAttribute("data-photo-item", "");
      tile.setAttribute("draggable", "true");
      if (item.kind === "existing") tile.setAttribute("data-existing", item.path);

      var img = document.createElement("img");
      if (item.kind === "existing") {
        img.src = item.src;
      } else {
        var url = URL.createObjectURL(item.file);
        urls.push(url);
        img.src = url;
      }
      img.alt = "";
      img.setAttribute("draggable", "false");
      tile.appendChild(img);

      if (index === 0) {
        var cover = document.createElement("span");
        cover.className = "photo-item__cover";
        cover.textContent = "Обложка";
        tile.appendChild(cover);
      }

      var del = button("delete", "Удалить фото", "×");
      del.className = "photo-item__del";
      tile.appendChild(del);

      var bar = document.createElement("div");
      bar.className = "photo-item__bar";
      var prev = button("prev", "Сдвинуть фото влево", "←");
      var coverBtn = button("cover", "Сделать обложкой", "★");
      var next = button("next", "Сдвинуть фото вправо", "→");
      prev.disabled = index === 0;
      coverBtn.disabled = index === 0;
      next.disabled = index === items.length - 1;
      bar.appendChild(prev);
      bar.appendChild(coverBtn);
      bar.appendChild(next);
      tile.appendChild(bar);

      grid.appendChild(tile);
    });

    empty.hidden = items.length > 0;
    syncForm();
  };

  var move = function (from, to) {
    if (from < 0 || from >= items.length || to < 0 || to >= items.length || from === to) return;
    var moved = items.splice(from, 1)[0];
    items.splice(to, 0, moved);
    render();
  };

  grid.addEventListener("click", function (event) {
    var actionNode = event.target.closest("[data-photo-action]");
    if (!actionNode || actionNode.disabled) return;
    var tile = actionNode.closest("[data-photo-item]");
    if (!tile) return;

    var index = Array.prototype.indexOf.call(grid.children, tile);
    var action = actionNode.getAttribute("data-photo-action");

    if (action === "delete") {
      var item = items[index];
      if (!item) return;
      if (item.kind === "existing") {
        var removed = document.createElement("input");
        removed.type = "hidden";
        removed.name = "remove_images[]";
        removed.value = item.path;
        removedBox.appendChild(removed);
      }
      items.splice(index, 1);
      render();
      return;
    }

    if (action === "prev") move(index, index - 1);
    if (action === "next") move(index, index + 1);
    if (action === "cover") move(index, 0);
  });

  grid.addEventListener("dragstart", function (event) {
    var tile = event.target.closest("[data-photo-item]");
    if (!tile) return;
    dragIndex = Array.prototype.indexOf.call(grid.children, tile);
    tile.classList.add("is-dragging");
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      try {
        event.dataTransfer.setData("text/plain", String(dragIndex));
      } catch (error) {
        /* некоторым браузерам dataTransfer недоступен */
      }
    }
  });

  grid.addEventListener("dragover", function (event) {
    if (dragIndex === null) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  });

  grid.addEventListener("drop", function (event) {
    if (dragIndex === null) return;
    event.preventDefault();
    var tile = event.target.closest("[data-photo-item]");
    var targetIndex = tile
      ? Array.prototype.indexOf.call(grid.children, tile)
      : items.length - 1;
    var from = dragIndex;
    dragIndex = null;
    move(from, targetIndex);
  });

  grid.addEventListener("dragend", function () {
    dragIndex = null;
    grid.querySelectorAll(".is-dragging").forEach(function (node) {
      node.classList.remove("is-dragging");
    });
  });

  input.addEventListener("change", function () {
    var picked = Array.prototype.slice.call(input.files || []);
    var known = {};
    newItems().forEach(function (item) { known[fileKey(item.file)] = true; });

    var room = max - items.length;
    picked.forEach(function (file) {
      if (room <= 0) return;
      var key = fileKey(file);
      if (known[key]) return;
      known[key] = true;
      items.push({ kind: "new", file: file });
      room -= 1;
    });

    render();
  });

  render();
})();
