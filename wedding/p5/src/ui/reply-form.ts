import { clamp } from '../kit/math.ts';
import { wedding } from '../wedding.ts';
import { savedReply, sendReply, type Reply } from './api.ts';
import { button, el } from './page.ts';

/**
 * The questions of the reply, filled in with what this guest sent before. The jetty and the invitation card each show one,
 * with their own button to send it; `again` tells the guest how to try that button once more.
 */
export function buildForm(guest: string, submit: HTMLButtonElement, again: string) {
  const saved = savedReply()?.reply;
  const form = el('form', 'reply-form');
  form.noValidate = true;
  const field = (label: string, control: HTMLElement) => {
    const wrap = el('label', 'field');
    wrap.append(el('span', 'label', label), control);
    return wrap;
  };
  const choices = (legend: string, type: 'radio' | 'checkbox', name: string, options: [value: string, text: string, on: boolean][]) => {
    const set = el('fieldset');
    set.append(el('legend', 'label', legend));
    const row = el('div', 'choices');
    const inputs = options.map(([value, text, on]) => {
      const label = el('label', 'choice');
      const input = el('input');
      Object.assign(input, { type, name, value, checked: on });
      label.append(input, el('span', '', text));
      row.append(label);
      return input;
    });
    set.append(row);
    return { set, inputs };
  };
  const name = el('input');
  Object.assign(name, { type: 'text', name: 'name', autocomplete: 'name', maxLength: 80, value: saved?.name ?? guest });
  const coming = choices('Will you come?', 'radio', 'coming', [['yes', 'Yes, rain or not', saved ? saved.coming : true], ['no', 'Sadly, no', saved ? !saved.coming : false]]);
  let count = saved?.guests || 1;
  const number = el('output', 'big', String(count));
  const change = (by: number) => { count = clamp(count + by, 1, 6); number.textContent = String(count); };
  const stepper = el('div', 'stepper');
  const fewer = button('chip', '−', () => change(-1));
  const more = button('chip', '+', () => change(1));
  fewer.setAttribute('aria-label', 'One guest fewer');
  more.setAttribute('aria-label', 'One guest more');
  stepper.append(el('span', 'label', 'Guests'), fewer, number, more);
  const events = choices('Join us for', 'checkbox', 'events', wedding.celebrations.map((c) => [c.name, c.name, saved?.coming ? saved.celebrations.includes(c.name) : true]));
  const meal = choices('Your meal', 'radio', 'meal', ['Vegetarian', 'Non-vegetarian', 'Vegan'].map((m) => [m, m, m === (saved?.meal || 'Vegetarian')]));
  const note = el('textarea');
  Object.assign(note, { name: 'note', rows: 1, maxLength: 600, value: saved?.note ?? '' });
  const attending = el('div', 'attending');
  attending.append(stepper, events.set, meal.set);
  const problem = el('p', 'problem');
  problem.setAttribute('role', 'alert');
  const who = field('Your name', name);
  form.append(who, coming.set, attending, field('A note, if you like', note), problem, submit);
  const refresh = () => { attending.hidden = !coming.inputs[0].checked; };
  coming.set.addEventListener('change', refresh);
  refresh();
  form.addEventListener('submit', (event) => event.preventDefault());

  const read = (): Reply => ({
    name: name.value.trim(),
    coming: coming.inputs[0].checked,
    guests: coming.inputs[0].checked ? count : 0,
    celebrations: coming.inputs[0].checked ? events.inputs.filter((input) => input.checked).map((input) => input.value) : [],
    meal: coming.inputs[0].checked ? meal.inputs.find((input) => input.checked)!.value : '',
    note: note.value.trim(),
  });
  const send = async () => {
    problem.textContent = '';
    const reply = read();
    try {
      await sendReply(reply);
    } catch {
      submit.before(problem);
      problem.textContent = `Your reply was not sent: the server did not answer. Check your connection and ${again}.`;
    }
  };
  return {
    form, send,
    /** False, with a message at the name, when the guest has not written one. */
    ready() {
      if (name.value.trim()) return true;
      who.after(problem);
      problem.textContent = 'Please write your name first.';
      name.focus({ preventScroll: true });
      return false;
    },
  };
}
