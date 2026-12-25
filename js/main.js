const metaDescription = document.querySelector('meta[name="description"]');
const english = {
    title: document.title,
    description: metaDescription.content,
    html: new Map(),
    attrs: new Map()
};
let lang = document.documentElement.lang === 'ja' ? 'ja' : 'en';

document.querySelectorAll('[data-i18n]').forEach(el => english.html.set(el, el.innerHTML));
document.querySelectorAll('[data-i18n-attr]').forEach(el => {
    const original = {};
    el.dataset.i18nAttr.split(';').forEach(pair => {
        const attr = pair.split(':')[0];
        original[attr] = el.getAttribute(attr);
    });
    english.attrs.set(el, original);
});

function applyLanguage(next) {
    lang = next;
    const ja = lang === 'ja';
    document.documentElement.lang = lang;

    document.title = ja ? translations['meta.title'] : english.title;
    metaDescription.content = ja ? translations['meta.description'] : english.description;

    english.html.forEach((html, el) => {
        el.innerHTML = ja ? translations[el.dataset.i18n] : html;
    });
    english.attrs.forEach((original, el) => {
        el.dataset.i18nAttr.split(';').forEach(pair => {
            const [attr, key] = pair.split(':');
            el.setAttribute(attr, ja ? translations[key] : original[attr]);
        });
    });

    document.querySelectorAll('.lang-switch button').forEach(b => {
        b.setAttribute('aria-pressed', b.dataset.lang === lang ? 'true' : 'false');
    });
    document.getElementById('f-language').value = lang;

    try {
        localStorage.setItem('wt-lang', lang);
    } catch (e) {
    }

    renderSlideText();
    document.querySelectorAll('.js-age').forEach(el => {
        el.textContent = translatorAge();
    });
}

function translatorAge() {
    const birth = new Date(2000, 9, 9);
    const today = new Date();
    const hadBirthday = today.getMonth() > birth.getMonth()
        || (today.getMonth() === birth.getMonth() && today.getDate() >= birth.getDate());
    return today.getFullYear() - birth.getFullYear() - (hadBirthday ? 0 : 1);
}

const shot = name => `assets/screenshots/${name}.jpg`;

const SLIDE_MS = 8000;
const games = releases.slice().reverse();
const showcase = document.getElementById('showcase');
const panel = document.getElementById('slide-panel');
const list = document.getElementById('game-list');
const shotImg = document.getElementById('slide-shot');
const thumbs = document.getElementById('slide-thumbs');
const backgrounds = [document.getElementById('bg-a'), document.getElementById('bg-b')];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pad = n => String(n).padStart(2, '0');
let active = 0;
let activeShot = 0;
let bgIndex = 0;
let timer = null;

showcase.style.setProperty('--slide-ms', `${SLIDE_MS}ms`);
document.getElementById('slide-total').textContent = pad(games.length);

const listButtons = games.map((game, i) => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    const img = document.createElement('img');
    img.src = `assets/${game.cover}.jpg`;
    img.alt = '';
    const title = document.createElement('span');
    title.className = 'game-list-title';
    button.append(img, title);
    button.addEventListener('click', () => {
        goTo(i);
        restart();
    });
    li.appendChild(button);
    list.appendChild(li);
    return button;
});

function showShot(n) {
    const game = games[active];
    activeShot = n;
    shotImg.src = shot(game.images[n]);
    shotImg.alt = ui[lang].screenshot(game.title[lang], n + 1, game.images.length);
    thumbs.querySelectorAll('button').forEach((b, k) => {
        b.setAttribute('aria-current', k === n ? 'true' : 'false');
    });
}

function renderSlideText() {
    const game = games[active];
    const cover = document.getElementById('slide-cover');
    cover.alt = ui[lang].keyArt(game.title[lang]);
    document.getElementById('slide-title').textContent = game.title[lang];
    document.getElementById('slide-developer').textContent = game.developer[lang];
    document.getElementById('slide-desc').textContent = game.description[lang];
    listButtons.forEach((b, n) => {
        b.querySelector('.game-list-title').textContent = games[n].title[lang];
    });
    shotImg.alt = ui[lang].screenshot(game.title[lang], activeShot + 1, game.images.length);
    thumbs.querySelectorAll('button').forEach((b, n) => {
        b.setAttribute('aria-label', ui[lang].showScreenshot(n + 1));
    });
}

function goTo(i) {
    active = (i + games.length) % games.length;
    const game = games[active];

    thumbs.innerHTML = '';
    game.images.forEach((name, n) => {
        const b = document.createElement('button');
        b.type = 'button';
        const img = document.createElement('img');
        img.src = shot(name);
        img.alt = '';
        b.appendChild(img);
        b.addEventListener('click', () => showShot(n));
        thumbs.appendChild(b);
    });
    showShot(0);

    document.getElementById('slide-cover').src = `assets/${game.cover}.jpg`;
    document.getElementById('slide-steam').href = game.steam;
    document.getElementById('slide-publisher').textContent = game.publisher;
    const dlsite = document.getElementById('slide-dlsite');
    dlsite.hidden = !game.dlsite;
    dlsite.href = game.dlsite || '#';
    document.getElementById('slide-index').textContent = pad(active + 1);
    renderSlideText();

    bgIndex = 1 - bgIndex;
    backgrounds[bgIndex].src = shot(game.images[0]);
    backgrounds[bgIndex].classList.add('is-active');
    backgrounds[1 - bgIndex].classList.remove('is-active');

    panel.classList.remove('is-changing');
    void panel.offsetWidth;
    panel.classList.add('is-changing');

    listButtons.forEach((b, n) => {
        b.setAttribute('aria-current', n === active ? 'true' : 'false');
    });
    const current = listButtons[active];
    current.style.display = 'none';
    void current.offsetWidth;
    current.style.display = '';
    const item = current.parentElement;
    if (list.scrollWidth > list.clientWidth) {
        list.scrollTo({left: item.offsetLeft - 16, behavior: 'smooth'});
    }
    if (list.scrollHeight > list.clientHeight) {
        list.scrollTo({top: item.offsetTop - (list.clientHeight - item.offsetHeight) / 2, behavior: 'smooth'});
    }
}

function restart() {
    clearInterval(timer);
    if (reduceMotion) {
        showcase.classList.remove('is-playing');
        return;
    }
    timer = setInterval(() => {
        if (!showcase.classList.contains('is-paused')) {
            goTo(active + 1);
        }
    }, SLIDE_MS);
}

document.getElementById('slide-prev').addEventListener('click', () => {
    goTo(active - 1);
    restart();
});
document.getElementById('slide-next').addEventListener('click', () => {
    goTo(active + 1);
    restart();
});

showcase.addEventListener('mouseenter', () => showcase.classList.add('is-paused'));
showcase.addEventListener('mouseleave', () => showcase.classList.remove('is-paused'));
showcase.addEventListener('focusin', () => showcase.classList.add('is-paused'));
showcase.addEventListener('focusout', () => showcase.classList.remove('is-paused'));

document.querySelectorAll('.lang-switch button').forEach(b => {
    b.addEventListener('click', () => applyLanguage(b.dataset.lang));
});

goTo(0);
applyLanguage(lang);
document.body.classList.add('i18n-ready');
restart();

const certDialog = document.getElementById('cert-dialog');
document.getElementById('cert-open').addEventListener('click', () => certDialog.showModal());
document.getElementById('cert-close').addEventListener('click', () => certDialog.close());
certDialog.addEventListener('click', e => {
    if (e.target === certDialog) {
        certDialog.close();
    }
});

const emailDialog = document.getElementById('email-dialog');
const emailCopyStatus = document.getElementById('email-copy-status');
document.getElementById('email-open').addEventListener('click', () => {
    emailCopyStatus.textContent = '';
    emailDialog.showModal();
});
document.getElementById('email-close').addEventListener('click', () => emailDialog.close());
document.getElementById('email-copy').addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(document.getElementById('email-address').textContent);
        emailCopyStatus.textContent = ui[lang].copied;
    } catch (err) {
        emailCopyStatus.textContent = ui[lang].copyFailed;
    }
});
emailDialog.addEventListener('click', e => {
    if (e.target === emailDialog) {
        emailDialog.close();
    }
});

const form = document.getElementById('inquiry-form');
const status = document.getElementById('form-status');
const submit = document.getElementById('inquiry-submit');

form.addEventListener('submit', async e => {
    e.preventDefault();
    submit.disabled = true;
    status.className = 'form-status';
    status.textContent = ui[lang].sending;

    try {
        const response = await fetch(form.action, {
            method: 'POST',
            headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
            body: JSON.stringify(Object.fromEntries(new FormData(form)))
        });
        const result = await response.json();

        if (!result.success) {
            throw new Error(result.message);
        }

        form.reset();
        document.getElementById('f-language').value = lang;
        status.className = 'form-status ok';
        status.textContent = ui[lang].sent;
    } catch (err) {
        status.className = 'form-status error';
        status.textContent = ui[lang].failed;
    } finally {
        submit.disabled = false;
    }
});
