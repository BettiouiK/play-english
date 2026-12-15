# See who plays and what they get wrong (Google Sheet, free)

1. Create a new Google Sheet (sheets.new). Name it "Play English results".
2. **Extensions → Apps Script.** Delete the sample code, paste all of `Code.gs`, click **Save**. Run `setup` once (▶) and allow access.
3. **Deploy → New deployment → Web app.** Execute as: **Me**. Who has access: **Anyone**. Deploy, copy the **Web app URL**.
4. Open `config.js` in your repo and paste the URL between the quotes. Commit.
5. Done. Tab **Answers** has every answer (student, game, question, what they typed, ✔/✘, attempt). Tab **Students** summarises answers, mistakes and last visit per student, plus the 20 hardest questions.

Students type their name on the home page; the site tells them their teacher can see their answers.
