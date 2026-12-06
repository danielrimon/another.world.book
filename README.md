# עולם אחר – האתר

אתר סטטי שמחובר ל־Firebase (פרויקט anotherworldbook).

## העלאה ל־GitHub Pages
1. יוצרים Repository חדש ב־GitHub (למשל `anotherworld`).
2. מעלים את כל הקבצים והתיקיות מהתיקייה הזאת (Add file › Upload files), כך ש־index.html יהיה בשורש.
3. Settings › Pages › Source: Deploy from a branch › main › / (root) › Save.
4. אחרי דקה־שתיים האתר עולה בכתובת https://<שם-המשתמש>.github.io/<שם-הריפו>/

## כניסת מנהל
נכנסים לכתובת האתר עם ‎#admin‎ בסוף, למשל:
https://<שם-המשתמש>.github.io/<שם-הריפו>/#admin
ומתחברים עם המייל והסיסמה שהגדרת ב־Firebase. אחרי הכניסה לוח הניהול מופיע באזור האישי.

## קבצים
- firebase.js – ההגדרות והחיבור ל־Firebase.
- firestore.rules – חוקי האבטחה (כבר מוגדרים בפרויקט; לשמירה בלבד).
