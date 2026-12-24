<?php
declare(strict_types=1);

require __DIR__ . '/lib.php';
require_login();

$id    = (string)($_GET['id'] ?? '');
$items = load_all();
$item  = $id !== '' ? find_item($items, $id) : null;

if ($id !== '' && $item === null) {
    http_response_code(404);
    exit('Новость не найдена. <a href="index.php">Вернуться к списку</a>');
}

$isNew   = $item === null;
$title   = (string)($item['title'] ?? '');
$subtitle = (string)($item['subtitle'] ?? '');
$text    = (string)($item['text'] ?? '');
$tag     = (string)($item['tag'] ?? 'Сервис');
$date    = (string)($item['date'] ?? date('Y-m-d'));
$status  = (string)($item['status'] ?? 'draft');
$image   = (string)($item['image'] ?? '');
$images  = normalize_images($item ?? []);
?>
<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title><?= $isNew ? 'Новая новость' : 'Редактирование новости' ?> — панель управления</title>
<link rel="icon" href="../assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../css/tokens.css">
<link rel="stylesheet" href="../css/news.css">
<link rel="stylesheet" href="assets/admin.css">
</head>
<body>
<div class="wrap">
  <div class="card">
    <div class="bar">
      <div class="brand">ДИПОЛЬ<span>Панель управления</span></div>
      <div class="user">
        <a class="btn btn--ghost btn--sm" href="index.php">← К списку</a>
        <a class="btn btn--ghost btn--sm" href="logout.php">Выйти</a>
      </div>
    </div>

    <form class="editor" method="post" action="save.php" enctype="multipart/form-data">
      <div class="editor__main">
        <h1 class="editor__title"><?= $isNew ? 'Новая новость' : 'Редактирование новости' ?></h1>

        <input type="hidden" name="action" value="save">
        <input type="hidden" name="id" value="<?= e($id) ?>">
        <input type="hidden" name="csrf" value="<?= e(csrf_token()) ?>">

        <div class="f">
          <label class="f__label" for="title">Заголовок</label>
          <input class="f__input" id="title" name="title" type="text" maxlength="80" required value="<?= e($title) ?>">
          <div class="f__hint">До 80 символов. Выводится на карточке и в списке.</div>
        </div>

        <div class="f">
          <label class="f__label" for="subtitle">Подзаголовок</label>
          <input class="f__input" id="subtitle" name="subtitle" type="text" maxlength="160" value="<?= e($subtitle) ?>">
          <div class="f__hint">До 160 символов. Короткий анонс под заголовком.</div>
        </div>

        <div class="f">
          <label class="f__label" for="text">Текст новости</label>
          <textarea class="f__area" id="text" name="text" rows="10"><?= e($text) ?></textarea>
          <div class="f__hint">Абзацы разделяйте пустой строкой. Ссылки можно вставлять как обычный текст.</div>
        </div>
      </div>

      <div class="editor__side">
        <div class="f">
          <label class="f__label">Фото</label>

          <div class="photo-manager" data-photo-manager data-max-images="<?= MAX_IMAGES ?>">
            <div class="photo-grid" data-photo-grid>
              <?php foreach ($images as $index => $img): ?>
                <div class="photo-item" data-photo-item data-existing="<?= e($img) ?>" draggable="true">
                  <img src="../<?= e($img) ?>" alt="" draggable="false">
                  <?php if ($index === 0): ?><span class="photo-item__cover">Обложка</span><?php endif; ?>
                  <button class="photo-item__del" type="button" data-photo-action="delete" aria-label="Удалить фото" title="Удалить фото">×</button>
                  <div class="photo-item__bar">
                    <button type="button" data-photo-action="prev" aria-label="Сдвинуть фото влево" title="Сдвинуть влево">←</button>
                    <button type="button" data-photo-action="cover" aria-label="Сделать обложкой" title="Сделать обложкой">★</button>
                    <button type="button" data-photo-action="next" aria-label="Сдвинуть фото вправо" title="Сдвинуть вправо">→</button>
                  </div>
                </div>
              <?php endforeach; ?>
            </div>
            <p class="photo-empty" data-photo-empty<?= $images ? ' hidden' : '' ?>>Фото не выбраны</p>
            <div class="photo-hidden" data-photo-removed></div>
            <div class="photo-hidden" data-photo-order></div>
          </div>

          <div class="drop">
            <input type="file" id="images" name="images[]" accept="image/jpeg,image/png,image/webp" multiple data-max-images="<?= MAX_IMAGES ?>">
            <b>Перетащите фото или нажмите</b>
            <span>JPG, PNG, WebP до 2 МБ · до <?= MAX_IMAGES ?> фото</span>
          </div>
          <div class="f__hint">Первое фото — обложка. Порядок меняйте стрелками или перетаскиванием.</div>
        </div>

        <div class="f">
          <label class="f__label" for="tag">Тег</label>
          <input class="f__input" id="tag" name="tag" type="text" list="tag-list" maxlength="24" value="<?= e($tag) ?>" placeholder="Например: График">
          <datalist id="tag-list">
            <?php foreach (TAGS as $t): ?><option value="<?= e($t) ?>"></option><?php endforeach; ?>
          </datalist>
          <div class="tag-chips" data-tag-chips>
            <?php foreach (TAGS as $t): ?>
              <button class="tag-chip" type="button" data-tag="<?= e($t) ?>" aria-pressed="<?= $t === $tag ? 'true' : 'false' ?>"><?= e($t) ?></button>
            <?php endforeach; ?>
          </div>
          <div class="f__hint">Нажмите готовый тег или впишите свой.</div>
        </div>

        <div class="f">
          <label class="f__label" for="date">Дата публикации</label>
          <input class="f__input" id="date" name="date" type="date" required value="<?= e($date) ?>">
        </div>

        <label class="switch">
          <input type="checkbox" name="published" value="1"<?= $status === 'published' ? ' checked' : '' ?>>
          Опубликовать сразу
        </label>

        <div class="side-actions">
          <button class="btn btn--ghost btn--block" type="button" data-pf-open>Предпросмотр</button>
          <button class="btn btn--primary btn--block" type="submit">Сохранить</button>
          <a class="btn btn--ghost btn--block" href="index.php">Отмена</a>
        </div>
      </div>
    </form>
  </div>
</div>

<div class="pf" id="pf" hidden>
  <div class="pf__box" role="dialog" aria-modal="true" aria-labelledby="pf-label" data-pf-box>
    <p class="pf__label" id="pf-label">Предпросмотр карточки</p>

    <div class="pf__tabs" role="tablist" aria-label="Где показывается карточка">
      <button class="pf__tab is-active" type="button" role="tab" id="pf-tab-home"
              aria-selected="true" aria-controls="pf-pane" data-pf-tab="home">Главная</button>
      <button class="pf__tab" type="button" role="tab" id="pf-tab-news"
              aria-selected="false" aria-controls="pf-pane" data-pf-tab="news">Все новости</button>
    </div>

    <p class="pf__caption" data-pf-caption></p>
    <div class="pf__pane" id="pf-pane" role="tabpanel" aria-labelledby="pf-tab-home" data-pf-pane></div>

    <button class="btn btn--ghost" type="button" data-pf-close>Закрыть</button>
  </div>
</div>

<script src="assets/photo-manager.js"></script>
<script src="assets/preview.js"></script>
<script src="assets/tags.js"></script>
</body>
</html>
