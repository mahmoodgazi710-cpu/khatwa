// محاكي Git صغير: يكفي لتعلّم اللقطات والفروع والدمج والمستودع البعيد، ويرسم الـ commits.
// الأوضاع: basics و branches محليان. remote و remote-team و remote-pr فيها مستودع بعيد وزميل وطلب سحب.
import { item, ball, text, link } from '../viz/scene.js';
import { t } from '../lang.js';

export class Git {
  constructor(mode) {
    this.mode = mode; this.commits = []; this.branches = {}; this.head = null; this.staged = new Set(); this.on = false; this.merges = [];
    this.files = mode === 'basics' ? { 'app.py': 'new', 'notes.txt': 'new' } : {};
    this.net = mode.startsWith('remote'); // هل يوجد خادم في هذا الوضع؟
    this.host = null; // المستودع على الخادم: { url, branches }
    this.remote = null; this.seen = {}; this.up = {}; this.pr = null; // الاسم المحلي للخادم، وآخر ما عرفناه عنه، وربط الفروع، وطلب السحب
    if (mode !== 'basics') this.commits.push({ id: 'C1', parents: [], msg: 'First version', files: ['app.py'], lane: 0 });
    if (['branches', 'remote', 'remote-pr'].includes(mode)) { this.on = true; this.head = 'main'; this.branches.main = 'C1'; }
    if (mode === 'remote-team') this.host = { url: 'https://github.com/team/site.git', branches: { main: 'C1' } };
    if (mode === 'remote-pr') { this.host = { url: 'https://github.com/team/app.git', branches: { main: 'C1' } }; this.remote = 'origin'; this.seen.main = 'C1'; this.up.main = 'main'; }
  }
  get(id) { return this.commits.find(c => c.id === id); }
  history(id) { const seen = new Set(), go = x => { if (!x || seen.has(x)) return; seen.add(x); this.get(x).parents.forEach(go); }; go(id); return seen; }

  run(line) {
    const words = (line.match(/"[^"]*"|'[^']*'|\S+/g) || []).map(w => w.replace(/^(["'])(.*)\1$/, '$2'));
    if (!words.length) return '';
    if (this.net && words[0] === 'cd') return '';
    if (this.net && words[0] === 'gh') return this.gh(words.slice(1));
    if (words[0] !== 'git') return words[0] === 'ls' ? Object.keys(this.files).join('  ') || 'app.py' : t(`الأمر ${words[0]} غير معروف هنا. الأوامر تبدأ بـ git.`, `${words[0]} is not known here. Commands start with git.`);
    const [, cmd, ...a] = words;
    if (cmd === 'init') { if (this.on) return t('المستودع موجود أصلًا.', 'The repository already exists.'); this.on = true; this.head = 'main'; return t('بدأ مستودع جديد على الفرع main.', 'Started a new repository on the branch main.'); }
    if (cmd === 'clone' && this.net) return this._clone(a);
    if (!this.on) return this.mode === 'remote-team' ? t(`لا يوجد مستودع على جهازك بعد. انسخه: git clone ${this.host.url}`, `There is no repository on your computer yet. Copy it: git clone ${this.host.url}`) : t('لا يوجد مستودع بعد. ابدأ بـ git init.', 'There is no repository yet. Start with git init.');
    const known = ['status', 'add', 'commit', 'log', 'branch', 'switch', 'checkout', 'merge', ...(this.net ? ['remote', 'push', 'fetch', 'pull'] : [])];
    if (known.includes(cmd)) return this['_' + cmd](a);
    const list = ['init', ...known.filter(k => k !== 'checkout'), ...(this.net ? ['clone'] : [])].join(', ');
    return t(`المحاكي يدعم: ${list}.`, `This simulator supports: ${list}.`);
  }
  _status() {
    const wait = Object.keys(this.files).filter(f => this.files[f] === 'new' && !this.staged.has(f)), link = this.up[this.head], [ahead, behind] = link ? this.gap() : [0, 0];
    return [t(`الفرع: ${this.head}`, `Branch: ${this.head}`),
      ahead ? t(`لقطات لم تُرفع بعد: ${ahead}`, `Commits not pushed yet: ${ahead}`) : '', behind ? t(`لقطات على ${this.remote}/${link} ليست في فرعك: ${behind}`, `Commits on ${this.remote}/${link} missing from your branch: ${behind}`) : '',
      this.staged.size ? t(`جاهز للحفظ: ${[...this.staged].join(', ')}`, `Staged: ${[...this.staged].join(', ')}`) : '', wait.length ? t(`غير مجهّز: ${wait.join(', ')}`, `Not staged: ${wait.join(', ')}`) : '',
      !this.staged.size && !wait.length ? t('لا يوجد ما يُحفظ.', 'Nothing to commit.') : ''].filter(Boolean).join('\n');
  }
  _add(a) {
    if (!a.length) return t('اكتب اسم الملف: git add app.py', 'Write the file name: git add app.py');
    const list = a.includes('.') ? Object.keys(this.files) : a, bad = list.find(f => !(f in this.files)); if (bad) return t(`لا يوجد ملف اسمه ${bad}.`, `There is no file named ${bad}.`);
    const add = list.filter(f => this.files[f] === 'new'); add.forEach(f => this.staged.add(f)); return add.length ? t(`تم تجهيز: ${add.join(', ')}`, `Staged: ${add.join(', ')}`) : t('لا توجد تعديلات جديدة.', 'There are no new changes.');
  }
  _commit(a) {
    const m = a.indexOf('-m'), msg = m >= 0 && a[m + 1]; if (!msg) return t('اكتب رسالة: git commit -m "message"', 'Write a message: git commit -m "message"');
    if (this.mode === 'basics' && !this.staged.size) return t('لا يوجد شيء مجهّز. استخدم git add أولًا.', 'Nothing is staged. Use git add first.');
    const files = [...this.staged]; files.forEach(f => { this.files[f] = 'saved'; }); this.staged.clear();
    const said = this.save(msg, [this.branches[this.head]].filter(Boolean), files);
    if (this.mode !== 'remote-team' || this.mate || this.head !== 'main') return said;
    // الزميل يرفع لقطته أثناء عملنا
    this.mate = this.make_commit('Fix title', [this.host.branches.main], [], 1); this.host.branches.main = this.mate;
    return said + '\n' + t(`وفي هذه اللحظة رفع زميلك Omar اللقطة ${this.mate} إلى الخادم.`, `At this moment your teammate Omar pushed ${this.mate} to the server.`);
  }
  make_commit(msg, parents, files, lane) { const id = 'C' + (this.commits.length + 1); this.commits.push({ id, parents, msg, files, lane }); return id; }
  save(msg, parents, files) {
    const id = this.make_commit(msg, parents, files, Math.max(0, Object.keys(this.branches).indexOf(this.head)));
    this.branches[this.head] = id; return `[${this.head} ${id}] ${msg}`;
  }
  _log() { const h = this.history(this.branches[this.head]); return this.commits.filter(c => h.has(c.id)).reverse().map(c => `${c.id}  ${c.msg}`).join('\n') || t('لا توجد لقطات بعد.', 'There are no commits yet.'); }
  _branch(a) { if (!a.length) return Object.keys(this.branches).map(b => (b === this.head ? '* ' : '  ') + b).join('\n'); if (a[0][0] === '-') return t('المحاكي يدعم: git branch و git branch name.', 'This simulator supports: git branch and git branch name.'); return this.make(a[0]); }
  make(n) { if (n in this.branches) return t(`الفرع ${n} موجود.`, `The branch ${n} already exists.`); if (!this.branches[this.head]) return t('اعمل لقطة واحدة على الأقل أولًا.', 'Make at least one commit first.'); this.branches[n] = this.branches[this.head]; return t(`أُنشئ الفرع ${n}.`, `Created the branch ${n}.`); }
  _switch(a) {
    const fresh = a[0] === '-c', n = fresh ? a[1] : a[0]; if (!n) return t('اكتب اسم الفرع.', 'Write the branch name.');
    if (fresh) { const had = n in this.branches, r = this.make(n); if (had || !(n in this.branches)) return r; } else if (!(n in this.branches)) return t(`لا يوجد فرع اسمه ${n}. لإنشائه: git switch -c ${n}`, `There is no branch named ${n}. To create it: git switch -c ${n}`);
    this.head = n; return t(`أنت الآن على ${n}.`, `You are now on ${n}.`);
  }
  _checkout(a) { return this._switch(a[0] === '-b' ? ['-c', a[1]] : a); }
  _merge(a) {
    const n = a[0], far = this.remote && n?.startsWith(this.remote + '/') ? this.seen[n.slice(this.remote.length + 1)] : undefined;
    if (!(n in this.branches) && !far) return n ? t(`لا يوجد فرع اسمه ${n}.`, `There is no branch named ${n}.`) : t('اكتب اسم الفرع الذي تريد دمجه.', 'Write the name of the branch you want to merge.');
    if (n === this.head) return t(`أنت على ${n} نفسه. انتقل إلى الفرع الآخر أولًا.`, `You are on ${n} itself. Switch to the other branch first.`);
    return this.join(n, far || this.branches[n]);
  }
  join(n, his) {
    const mine = this.branches[this.head]; if (this.history(mine).has(his)) return t('لا يوجد جديد للدمج.', 'Already up to date.');
    this.merges.push([n, this.head]);
    if (!mine || this.history(his).has(mine)) { this.branches[this.head] = his; return t(`Fast-forward: ${this.head} وصل إلى ${his}.`, `Fast-forward: ${this.head} is now at ${his}.`); }
    return this.save(`Merge ${n}`, [mine, his], []);
  }

  // ——— المستودع البعيد ———
  /** [لقطات عندي وليست هناك، والعكس] حسب آخر ما عرفناه */
  gap() { const mine = this.history(this.branches[this.head]), his = this.history(this.seen[this.up[this.head]]); return [[...mine].filter(c => !his.has(c)).length, [...his].filter(c => !mine.has(c)).length]; }
  noRemote(name) {
    if (!this.remote) return t('لا يوجد مستودع بعيد مرتبط. اربطه: git remote add origin URL', 'No remote is connected. Connect one: git remote add origin URL');
    return name && name !== this.remote ? t(`لا يوجد مستودع بعيد اسمه ${name}. الاسم عندك: ${this.remote}`, `There is no remote named ${name}. Yours is called ${this.remote}`) : '';
  }
  _clone(a) {
    if (this.on) return t('أنت داخل مستودع أصلًا، ولا تحتاج إلى نسخه.', 'You are already inside a repository, so there is nothing to clone.');
    if (!a[0]) return t(`اكتب العنوان: git clone ${this.host.url}`, `Write the address: git clone ${this.host.url}`);
    if (a[0].replace(/\.git$/, '') !== this.host.url.replace(/\.git$/, '')) return t(`لا يوجد مستودع في هذا العنوان. المطلوب: ${this.host.url}`, `There is no repository at this address. Use: ${this.host.url}`);
    Object.assign(this, { on: true, head: 'main', remote: 'origin', branches: { main: this.host.branches.main }, seen: { ...this.host.branches }, up: { main: 'main' } });
    return t('نُسخ المشروع كله مع تاريخه، وأصبح الخادم مرتبطًا باسم origin. المحاكي نقلك إلى المجلد الجديد.', 'Copied the whole project with its history, and the server is connected as origin. The simulator moved you into the new folder.');
  }
  _remote(a) {
    if (!a.length || a[0] === '-v') return !this.remote ? t('لا يوجد مستودع بعيد.', 'There is no remote.') : a.length ? `${this.remote}  ${this.host.url}` : this.remote;
    if (a[0] === 'remove' || a[0] === 'rm') { const no = this.noRemote(a[1]); if (no) return no; Object.assign(this, { remote: null, seen: {}, up: {}, host: this.mode === 'remote' ? null : this.host }); return t('أُزيل الربط. المستودع على الخادم لم يتغير.', 'Removed the connection. The repository on the server did not change.'); }
    if (a[0] !== 'add' || !a[2]) return t('اكتب الاسم ثم العنوان: git remote add origin URL', 'Write the name and then the address: git remote add origin URL');
    if (this.remote) return t(`يوجد مستودع بعيد اسمه ${this.remote}.`, `There is already a remote named ${this.remote}.`);
    if (!/^(https:\/\/|git@).+/.test(a[2])) return t('العنوان يبدأ بـ https:// أو git@', 'The address starts with https:// or git@');
    this.remote = a[1]; this.host ||= { url: a[2], branches: {} };
    return t(`ارتبط مستودعك بالعنوان ${a[2]} باسم ${a[1]}. لم يُرفع شيء بعد.`, `Connected your repository to ${a[2]} as ${a[1]}. Nothing has been pushed yet.`);
  }
  _push(a) {
    if (a.some(x => x === '-f' || x.startsWith('--force'))) return t('المحاكي لا يدعم --force، لأنه قد يمحو لقطات زملائك.', 'This simulator does not support --force, because it can wipe out other people\'s commits.');
    const track = a.some(x => x === '-u' || x === '--set-upstream'), [name, given] = a.filter(x => x[0] !== '-'), no = this.noRemote(name); if (no) return no;
    const b = given || this.head, me = this.branches[b];
    if (!me) return b in this.branches || b === this.head ? t('لا توجد لقطات لرفعها.', 'There are no commits to push.') : t(`لا يوجد فرع اسمه ${b}.`, `There is no branch named ${b}.`);
    if (!given && !this.up[b]) return t(`الفرع ${b} لا يعرف مكانه على الخادم بعد. اكتب: git push -u ${this.remote} ${b}`, `The branch ${b} does not know its place on the server yet. Write: git push -u ${this.remote} ${b}`);
    const there = this.host.branches[b]; if (track) this.up[b] = b;
    if (there === me) { this.seen[b] = me; return t('كل شيء مرفوع.', 'Everything up-to-date.'); }
    if (there && !this.history(me).has(there)) return t(`! [rejected] ${b} -> ${b}\nعلى الخادم لقطات ليست عندك. اجلبها بـ git pull ثم ارفع من جديد.`, `! [rejected] ${b} -> ${b}\nThe server has commits you do not have. Bring them in with git pull, then push again.`);
    this.host.branches[b] = this.seen[b] = me;
    return `${there ? `${there}..${me}` : '* [new branch]'}  ${b} -> ${b}`;
  }
  _fetch(a) {
    const no = this.noRemote(a.find(x => x[0] !== '-')); if (no) return no;
    const news = Object.keys(this.host.branches).filter(b => this.seen[b] !== this.host.branches[b]); Object.assign(this.seen, this.host.branches);
    return news.length ? news.map(b => `${this.remote}/${b} → ${this.seen[b]}`).join('\n') + '\n' + t('عرفنا الجديد، وفرعك لم يتغير.', 'We know what is new, and your branch has not changed.') : t('لا يوجد جديد على الخادم.', 'Nothing new on the server.');
  }
  _pull(a) {
    const [name, given] = a.filter(x => x[0] !== '-'), no = this.noRemote(name); if (no) return no;
    if (a.some(x => x.startsWith('--rebase'))) return t('المحاكي يدعم الدمج فقط: git pull --no-rebase', 'This simulator only supports merging: git pull --no-rebase');
    const b = given || this.up[this.head]; if (!b) return t(`الفرع ${this.head} غير مرتبط بفرع على الخادم. اكتب: git pull ${this.remote} main`, `The branch ${this.head} is not linked to a branch on the server. Write: git pull ${this.remote} main`);
    if (!this.host.branches[b]) return t(`لا يوجد فرع اسمه ${b} على الخادم.`, `There is no branch named ${b} on the server.`);
    Object.assign(this.seen, this.host.branches); const his = this.seen[b], mine = this.branches[this.head];
    // مثل Git الحقيقي: إذا تفرّق العملان يجب أن تختار طريقة الجمع بنفسك
    if (mine && !a.includes('--no-rebase') && !this.history(his).has(mine) && !this.history(mine).has(his)) return t('عندك لقطات وعلى الخادم لقطات أخرى، فيجب أن تختار طريقة الجمع. للدمج اكتب: git pull --no-rebase', 'You have commits and the server has different ones, so you must choose how to combine them. To merge, write: git pull --no-rebase');
    return this.join(`${this.remote}/${b}`, his);
  }
  /** أداة GitHub: طلب السحب يعيش على الخادم، لا في Git نفسه */
  gh([area, cmd]) {
    if (area !== 'pr' || !['create', 'merge', 'status', 'view'].includes(cmd)) return t('المحاكي يدعم: gh pr create و gh pr merge --merge', 'This simulator supports: gh pr create and gh pr merge --merge');
    if (!this.on || !this.remote) return t('اربط مستودعك بالخادم أولًا.', 'Connect your repository to the server first.');
    if (cmd === 'create') {
      const b = this.head, there = this.host.branches[b], main = this.host.branches.main;
      if (b === 'main') return t('أنت على main. أنشئ فرعًا أولًا، لأن طلب السحب يقترح إدخال فرع إلى main.', 'You are on main. Create a branch first, because a pull request proposes bringing a branch into main.');
      if (!there) return t(`الفرع ${b} ليس على الخادم. ارفعه أولًا: git push -u ${this.remote} ${b}`, `The branch ${b} is not on the server. Push it first: git push -u ${this.remote} ${b}`);
      if (this.pr?.open) return t('يوجد طلب سحب مفتوح.', 'There is already an open pull request.');
      if (this.history(main).has(there)) return t('لا يوجد فرق بين الفرع و main. اعمل لقطة وارفعها أولًا.', 'There is no difference between the branch and main. Make a commit and push it first.');
      this.pr = { from: b, open: true }; return t(`فُتح طلب السحب رقم 1: ${b} ← main. راجعه زملاؤك ووافقوا عليه.`, `Opened pull request 1: ${b} into main. Your teammates reviewed it and approved it.`);
    }
    if (!this.pr) return t('لا يوجد طلب سحب. اكتب: gh pr create', 'There is no pull request. Write: gh pr create');
    if (cmd !== 'merge') return this.pr.open ? t(`طلب مفتوح: ${this.pr.from} إلى main`, `Open: ${this.pr.from} into main`) : t(`طلب مدموج: ${this.pr.from} إلى main`, `Merged: ${this.pr.from} into main`);
    if (!this.pr.open) return t('طلب السحب مدموج أصلًا.', 'The pull request is already merged.');
    this.host.branches.main = this.make_commit('Merge pull request', [this.host.branches.main, this.host.branches[this.pr.from]], [], 0); this.pr = { ...this.pr, open: false, id: this.host.branches.main };
    return t(`دُمج الطلب على الخادم باللقطة ${this.pr.id}. فرع main على جهازك لم يتغير بعد.`, `Merged on the server as ${this.pr.id}. The branch main on your computer has not changed yet.`);
  }

  frame() {
    const gap = this.net ? 3.1 : 2.3, at = new Map(this.commits.map((c, i) => [c.id, i])), items = [], links = [];
    /** يرسم مجموعة لقطات مع أسماء الفروع. مع الخادم لا نكتب الرسائل (تظهر في git log)، وأسماء الصف السفلي تحته حتى لا تغطيها الأسهم */
    const row = (pre, ids, tags, y0, tone) => {
      for (const c of this.commits) if (ids.has(c.id)) { const names = tags(c.id); items.push(ball(pre + c.id, at.get(c.id) * gap, y0 + c.lane * 2, { w: 1.2, h: 1.2, d: 1.2, label: c.id, tone: tone(c), ...(names.length ? { [this.net && !c.lane ? 'sub' : 'cap']: names.join(' · ') } : {}), ...(this.net ? {} : { sub: c.msg.slice(0, 16) }) })); for (const p of c.parents) links.push(link(pre + c.id, pre + p, { arrow: true })); }
    };
    const all = refs => new Set(Object.values(refs).flatMap(id => [...this.history(id)]));
    const mine = this.net ? new Set([...all(this.branches), ...all(this.seen)]) : new Set(this.commits.map(c => c.id));
    const none = this.on ? t('لا توجد لقطات بعد', 'No commits yet') : t('لا يوجد مستودع بعد', 'No repository yet');
    const right = Math.max(1, this.commits.length - 1) * gap + 2;
    if (this.on) row('', mine, id => [...Object.keys(this.branches).filter(b => this.branches[b] === id).map(b => b === this.head ? '► ' + b : b), ...Object.keys(this.seen).filter(b => this.seen[b] === id).map(b => `${this.remote}/${b}`)], 0, c => this.branches[this.head] === c.id ? 'active' : c.lane ? 'pivot' : 'idle');
    if (!this.net) { if (!items.length) items.push(text('none', 0, 0, none, { w: 6 })); return { items, links }; }
    if (!items.length) items.push(text('none', 1.4, 0, none, { w: 6, h: 0.95, tone: 'dim' }));
    const top = Math.max(0, ...this.commits.filter(c => mine.has(c.id)).map(c => c.lane)) * 2 + 1.3, high = top + 2, big = { w: 4.6, h: 0.95 };
    items.push(text('me', -4.4, 0, t('جهازك', 'Your computer'), big), text('srv', -4.4, high, t('الخادم', 'Server'), big), item('sea', (right - 6) / 2, top + 0.3, { w: right + 6, h: 0.08, d: 0.6, tone: 'dim' }), text('pad', right + 0.4, 0, '', { w: 0.4 }));
    const far = this.host?.branches || {};
    if (Object.keys(far).length) row('r', all(far), id => [...Object.keys(far).filter(b => far[b] === id), ...(this.pr?.open && far[this.pr.from] === id ? ['PR'] : [])], high, c => far.main === c.id ? 'done' : c.lane ? 'pivot' : 'idle');
    else items.push(text('empty', 1.4, high, this.host ? t('مستودع فارغ', 'Empty repository') : t('غير مرتبط بعد', 'Not connected yet'), { w: 6, h: 0.95, tone: 'dim' }));
    return { items, links };
  }
  check() {
    const f = this.branches.feature, far = this.host?.branches || {}, main = this.branches.main;
    if (this.mode === 'basics') return [[t('بدأت مستودعًا', 'You started a repository'), this.on], [t('لقطة فيها app.py فقط', 'A commit with only app.py'), this.commits.some(c => c.files.join() === 'app.py')], [t('لقطة ثانية فيها notes.txt فقط', 'A second commit with only notes.txt'), this.commits.some((c, i) => i > 0 && c.files.join() === 'notes.txt')]];
    if (this.mode === 'remote') return [[t('أضفت المستودع البعيد origin', 'You added the remote origin'), this.remote === 'origin'], [t('رفعت الفرع main', 'You pushed the branch main'), !!far.main], [t('اللقطة الجديدة وصلت إلى الخادم', 'The new commit reached the server'), !!far.main && far.main !== 'C1' && far.main === main]];
    if (this.mode === 'remote-team') return [[t('نسخت المشروع إلى جهازك', 'You cloned the project'), this.on && !!this.remote], [t('عملت لقطة على main', 'You made a commit on main'), !!this.mate], [t('دمجت عمل زميلك مع عملك', 'You merged your teammate\'s work with yours'), !!this.mate && this.history(main).has(this.mate)], [t('رفعت النتيجة إلى الخادم', 'You pushed the result to the server'), !!this.mate && far.main !== this.mate && far.main === main]];
    if (this.mode === 'remote-pr') return [[t('رفعت الفرع feature وفيه لقطة جديدة', 'You pushed the branch feature with a new commit'), !!far.feature && far.feature !== 'C1'], [t('فتحت طلب سحب', 'You opened a pull request'), !!this.pr], [t('دُمج الطلب على الخادم', 'The request was merged on the server'), !!this.pr && !this.pr.open], [t('main على جهازك فيه النتيجة', 'main on your computer has the result'), !!this.pr?.id && this.history(main).has(this.pr.id)]];
    return [[t('يوجد فرع feature', 'There is a branch feature'), !!f], [t('عليه لقطة جديدة', 'It has a new commit'), !!f && f !== 'C1'], [t('رجعت إلى main', 'You went back to main'), !!f && this.head === 'main' && this.commits.length > 1], [t('دمجت feature في main', 'You merged feature into main'), this.merges.some(m => m[0] === 'feature' && m[1] === 'main')]];
  }
}
