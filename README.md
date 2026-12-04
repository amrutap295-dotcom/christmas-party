# 🎄 Christmas Party Website

A static party site with a countdown, location and map, RSVP form, and a **Secret Santa draw with rules** (e.g. couples and siblings never draw each other). It needs no server or database, so it runs for free on GitHub Pages.

| Page | Who it's for |
|---|---|
| `index.html` | Guests: date, countdown, schedule, map, RSVP, Secret Santa info |
| `santa.html` | You, the organizer: add people and rules, draw names, send links |
| `reveal.html` | Each guest's private link: tap the gift to see who they're buying for |

## 1. Customize it

Edit **`config.js`**. Everything on the site comes from there: title, date and time, address, dress code, schedule, budget, participants and "can't draw each other" pairs.

## 2. Set up RSVPs (choose one)

A static site can't store data by itself, so RSVPs go to one of these:

- **Formspree (recommended).** Responses arrive in your email inbox and in a dashboard.
  1. Sign up at https://formspree.io and create a form.
  2. Copy the form ID (the part after `/f/`, e.g. `xyzabcd`).
  3. Put it in `config.js`: `formspreeId: "xyzabcd"`.
- **WhatsApp.** Set `whatsapp: "919876543210"` (country code + number, digits only). Guests' WhatsApp opens with their RSVP already typed.
- **Email.** Set `email: "you@example.com"`. Guests' email app opens with their RSVP already typed.

## 3. Put it on GitHub Pages

1. Create a new repository on GitHub, e.g. `christmas-party`.
2. Upload all these files, either with **Add file → Upload files** on GitHub or with git:
   ```bash
   git init
   git add .
   git commit -m "Christmas party site"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/christmas-party.git
   git push -u origin main
   ```
3. In the repository, open **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, then **main** and **/ (root)**, and click **Save**.
4. After about a minute the site is live at `https://YOUR-USERNAME.github.io/christmas-party/`.

## 4. Run the Secret Santa draw

1. **Run the draw on the live site**, so the links point to it: open `https://YOUR-USERNAME.github.io/christmas-party/santa.html`.
2. Check the people and rules. Add or remove them, and add rules such as *Couple*, *Siblings* or *Had each other last year*.
3. Click **Draw names**. The draw always respects every rule. If no valid draw exists (for example, too many rules for too few people), it tells you why.
4. Next to each name, click **WhatsApp** or **Copy** and send that person **only their own link**.

How the secrecy works:
- Each pairing is scrambled inside that person's link (after the `#`), so the results are never sent to or stored on any server. You won't see who has whom unless you open someone else's link.
- This is obfuscation, not real encryption. It's fine for a family party, but anyone who opens another person's link will see that person's assignment.
- Your list, rules and links are saved in **your browser only**. If you draw again, every old link stops matching, so send everyone their new link.

## Run it locally

```bash
python -m http.server 8080
```
Then open http://localhost:8080.
