// Confirms a click on the button itself: a check draws itself, the word changes and the button pulses once (the CSS animates).
import { actionIcon } from './action-icons.js';

export function confirmButton(button, doneText) {
  const check = actionIcon(button.ownerDocument, 'check');
  check.classList.add('confirm-check');
  check.querySelector('path').setAttribute('pathLength', '1');
  button.replaceChildren(check, doneText);
  button.classList.remove('is-confirmed');
  void button.offsetWidth; // lets the pulse play again on a second click
  button.classList.add('is-confirmed');
}

export function resetButton(button, text) {
  button.classList.remove('is-confirmed');
  button.replaceChildren(text);
}
