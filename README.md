# 🍬 Candy Land Party

A local-network multiplayer Candy Land game for parties. Players join on their phones via a QR code — no app install needed.

---

## What you need

- A laptop or desktop computer (Mac, Windows, or Linux) to act as the server
- Everyone on the same WiFi network
- Node.js installed on the server computer → https://nodejs.org (LTS version)

---

## First-time setup

Open a terminal and run:

```bash
cd candyland-party
npm run setup
npm run build
```

This installs all dependencies and builds the React frontend. You only need to do this once.

On first run, the server will automatically create a `.env` with a generated admin password and print it to the console. You can change it anytime by editing `.env`.

---

## Running the game

```bash
npm start
```

You'll see output like:

```
🍬  Candy Land Party Server

   Local:   http://localhost:3000
   Network: http://192.168.1.42:3000  ← scan this as a QR code!

   Admin password: hunter2  ← from your .env
```

**The Network URL is what you share with players.** You can:
- Turn it into a QR code using any free QR generator (e.g. qr-code-generator.com)
- Or just have people type it into their phone browser

---

## How to play

### Physical (walk-around) mode
1. Print or display the board map in your house, placing colored stickers/cards at each space
2. Players join via QR code and tap **Draw a Card**
3. Their phone tells them which color sticker to walk to next
4. First person to reach Candy Castle wins!

### Online mode
- Fully played on phones, turn-based
- No physical movement needed

---

## Admin panel

Go to the game URL and tap **Host / Admin Panel** at the bottom. Use the password you set via `ADMIN_PASSWORD`.

From the admin panel you can:
- Start the game (choose Physical or Online mode)
- See everyone's position
- Manually move players (useful if someone's phone dies)
- Kick players
- Add players manually
- Reset the board between rounds
- See the QR code and network URL

### Changing the admin password

Edit `.env` and update `ADMIN_PASSWORD`, then restart the server. The server reads `.env` automatically on startup and will refuse to start if `ADMIN_PASSWORD` is missing.

---

## Customizing the board

Edit `board.json` to change:
- **Special locations** (name, position, emoji, description)
- **Licorice spaces** (positions where you skip a turn)
- **Colors** (order of the color sequence)
- **Card counts** (how many single/double cards per color)

You can eventually map the board positions to real rooms in your house by adjusting `specialLocations` positions to match where stickers are placed.

---

## Troubleshooting

**Players can't connect:**
- Make sure your computer and the players' phones are on the same WiFi
- Check that your firewall isn't blocking port 3000
- Double-check your `.env` file has `PORT=3000` and a valid `ADMIN_PASSWORD`

**"command not found: node":**
- Install Node.js from https://nodejs.org

**Blank screen after building:**
- Run `npm run build` again from the `candyland-party` folder

---

## Development (hot reload)

If you want to edit the code with live reloading, run these in two separate terminals:

```bash
# Terminal 1 - backend
npm run dev:server

# Terminal 2 - frontend  
npm run dev:client
```

Then open `http://localhost:5173` in your browser.
