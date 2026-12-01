<?php require __DIR__ . '/partials/header.html.php'; ?>

<?php /* Only the shell: public/js/users.js fills the list from GET /api/users. */ ?>
<section
    class="admin-page users-panel"
    aria-labelledby="users-panel-heading"
    data-users-panel
    data-endpoint="/api/users"
>
    <header class="admin-hero">
        <div>
            <p class="admin-eyebrow">AniVibe · <?= $escape($t('admin.eyebrow')) ?></p>
            <h1 id="users-panel-heading"><?= $escape($t('admin.users_panel.title')) ?></h1>
            <p class="admin-intro"><?= $escape($t('admin.users_panel.intro')) ?></p>
        </div>
        <button type="button" data-users-refresh><?= $escape($t('admin.users_panel.refresh')) ?></button>
    </header>

    <p><a href="/admin?tab=users"><?= $escape($t('admin.back_to_panel')) ?></a></p>

    <p class="admin-notice users-panel__status" data-users-status role="status" aria-live="polite">
        <?= $escape($t('js.users.loading')) ?>
    </p>

    <noscript>
        <p class="admin-notice admin-notice-error"><?= $escape($t('admin.users_panel.noscript')) ?></p>
    </noscript>

    <ul class="admin-list users-list" data-users-list aria-label="<?= $escape($t('admin.users_panel.list')) ?>"></ul>

    <nav class="admin-pagination users-panel__pagination" data-users-pagination aria-label="<?= $escape($t('admin.pagination')) ?>" hidden>
        <button type="button" data-users-page="previous"><?= $escape($t('view.interface.previous')) ?></button>
        <span data-users-page-label></span>
        <button type="button" data-users-page="next"><?= $escape($t('view.interface.next')) ?></button>
    </nav>
</section>

<?php require __DIR__ . '/partials/footer.html.php'; ?>
