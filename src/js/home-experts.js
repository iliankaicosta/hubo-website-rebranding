// "Vraag het aan een expert" on the home page: an appointment with the expert of the pressed button (feedback Ilian, 1 Jan).
import { openAppointment } from './appointment.js';
import { resolveMyStore } from './my-store.js';

export function askExpert({ document, data, storage, stores = [], link }) {
  if (document.querySelector('.appointment')) return; // pressed twice while it was loading
  const advisor = data.advisors.find((a) => a.id === link.dataset.advisor);
  openAppointment({ document, data, advisor, store: resolveMyStore(storage, data, stores), opener: link });
}
