# u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/A156413/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/A156413/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Spellbound** is the word game where your words cast spells. Drag across touching letters on a 6×6 board to spell a word (3+ letters), submit it, and the word itself casts a spell: a palindrome doubles your score (ECHO), a word ending in -ING reshuffles the board (STORM SURGE), a double letter flips it (MIRROR), seven letters or more pays +50 (EPIC), a rare letter pays +30 (RARE RUNE), and a word starting with a vowel buys +5 seconds (VOWEL VERSE). Reach 150 points before the 2-minute sand runs out.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network: the game is plain static files under game/.

## How to play

- **Drag** across touching letters (including diagonals) to spell a word, **Enter** to submit, **Backspace** to undo a letter, **Esc** to clear.
- Words must be in the game's 2,300-word list. Letter values reward rare letters; longer words earn a length bonus.
- Every valid word casts exactly one spell — the first its shape matches — and the board answers: ECHO doubles, STORM reshuffles, MIRROR flips, EPIC and RARE RUNE pay bonuses, VOWEL VERSE adds time.
- **H** shows the rules and spell list, **M** mutes, **R** restarts. Best score is kept in the browser.

---

<sub>Entered on [make.fun](https://make.fun/?ref=vr99z7h1&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
