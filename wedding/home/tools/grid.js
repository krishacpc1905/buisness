// Press G to see the columns. tools/serve.mjs adds this file to the page on this computer; the website itself never loads it.
const columns = Object.assign(document.createElement('div'), { id: 'columns', hidden: true, ariaHidden: 'true' });
columns.innerHTML = `<style>
  #columns { position: fixed; inset: 0; z-index: 99; padding-inline: var(--margin); pointer-events: none; }
  #columns .cols { height: 100%; grid-template-rows: 100%; grid-auto-rows: 0; overflow: hidden; }
  #columns i { grid-column: auto; background: rgb(0 190 255 / .22); box-shadow: inset 1px 0 rgb(0 150 220), inset -1px 0 rgb(0 150 220); }
</style><div class="cols">${'<i></i>'.repeat(12)}</div>`;
document.body.append(columns);
addEventListener('keydown', (e) => {
  if ((e.key !== 'g' && e.code !== 'KeyG') || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, select, textarea')) return;
  columns.hidden = !columns.hidden;
});
