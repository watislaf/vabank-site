/* Launch list signup.
   Paste the Buttondown username between the quotes once the account exists
   (buttondown.com, free up to 100 subscribers). Empty: the box keeps the old
   "email us" button, so nothing breaks before the list is set up. */
const BUTTONDOWN_USER = 'pixelowski';

(() => {
  const box = document.querySelector('[data-signup]');
  if (!box || !/^[a-z0-9_-]+$/i.test(BUTTONDOWN_USER)) return;

  const frame = document.createElement('iframe');
  frame.name = 'signup-sink';
  frame.hidden = true;
  frame.title = 'Signup';
  document.body.append(frame);

  box.querySelector('[data-fallback]')?.remove();
  const form = document.createElement('form');
  form.action = `https://buttondown.com/api/emails/embed-subscribe/${BUTTONDOWN_USER}`;
  form.method = 'post';
  form.target = 'signup-sink';
  form.innerHTML =
    '<input type="email" name="email" required placeholder="you@example.com" aria-label="Your email" autocomplete="email">' +
    '<input type="hidden" name="tag" value="launch">' +
    '<button class="btn mint" type="submit">✉ TELL ME AT LAUNCH</button>';
  const fine = document.createElement('p');
  fine.className = 'fine';
  fine.innerHTML = 'One email at launch, maybe one before. No spam, unsubscribe any time. <a href="privacy.html">Privacy</a>';
  box.append(form, fine);

  form.addEventListener('submit', () => {
    setTimeout(() => {
      form.remove();
      fine.remove();
      const ok = document.createElement('p');
      ok.className = 'done';
      ok.textContent = 'CHECK YOUR INBOX TO CONFIRM ✔';
      box.append(ok);
    }, 300);
  });
})();
