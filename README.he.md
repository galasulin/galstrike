<p align="center"><a href="https://galasulin.github.io/galstrike/"><img src="docs/showcase/hero.png" alt="GalStrike, משחק תלת-ממד בעולם פתוח שרץ בדפדפן" width="100%"></a></p>

<div align="center">

# GalStrike

**משחק תלת-ממד בעולם פתוח, עם תנועה על קורים בין גורדי שחקים, שרץ בלשונית דפדפן על Three.js ו-WebGL2.**

🇬🇧 [English](README.md) · 🇮🇱 [עברית](README.he.md)

<a href="https://galasulin.github.io/galstrike/"><img src="https://img.shields.io/badge/▶%20PLAY%20NOW-live%20in%20the%20browser-e3262f?style=for-the-badge" alt="לשחק עכשיו"/></a>

![Three.js](https://img.shields.io/badge/Three.js-r186-000000?style=flat-square&logo=threedotjs&logoColor=white)
![WebGL2](https://img.shields.io/badge/WebGL2-990000?style=flat-square&logo=webgl&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2023-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![AI agents](https://img.shields.io/badge/Built%20with-AI%20coding%20agents-D97757?style=flat-square)
![Deploy](https://img.shields.io/github/actions/workflow/status/galasulin/galstrike/pages.yml?style=flat-square&label=GitHub%20Pages)

[**דמו חי**](https://galasulin.github.io/galstrike/) · [מסכים](#מסכים) · [ארכיטקטורה](#ארכיטקטורה) · [טכנולוגיה](#פרמטרים-טכניים)

<img src="docs/screenshots/swing.webp" alt="תנועה על קורים לאורך שדרה במנהטן בחליפת GalStrike (הקלטה בזמן אמת)" width="100%"/>
<sub>הקלטת משחק בזמן אמת · חליפת GalStrike</sub>

</div>

---

<div dir="rtl" align="right">

## במבט מהיר

| | |
|---|---|
| **סוג** | משחק פעולה בתלת-ממד בזמן אמת, עולם פתוח, רץ בדפדפן |
| **סטטוס** | באוויר ב-GitHub Pages, נפרס אוטומטית בכל push ל-`main` |
| **סטאק** | JavaScript (ES modules) · Three.js r186 · WebGL2 · N8AO · Vite 8 |
| **התפקיד שלי** | בעלים והכוונת המוצר; הקוד נכתב בעזרת סוכני AI בהכוונה שלי |
| **דמו חי** | [galasulin.github.io/galstrike](https://galasulin.github.io/galstrike/) |
| **שפות** | אנגלית ועברית (ממשק RTL מלא) |

## מסכים

<table>
  <tr>
    <td width="33%"><a href="public/assets/loading/01.webp"><img src="public/assets/loading/01.webp" width="100%"></a><br><sub><b>מידטאון</b> · שעת זהב</sub></td>
    <td width="33%"><a href="docs/screenshots/galstrike-rooftop-night.jpg"><img src="docs/screenshots/galstrike-rooftop-night.jpg" width="100%"></a><br><sub><b>גג בלילה</b> · חליפת GalStrike, צילום מתוך המשחק</sub></td>
    <td width="33%"><a href="docs/screenshots/gameplay-street.jpg"><img src="docs/screenshots/gameplay-street.jpg" width="100%"></a><br><sub><b>גובה הרחוב</b> · תנועה והולכי רגל חיים</sub></td>
  </tr>
  <tr>
    <td width="33%"><a href="public/assets/loading/02.webp"><img src="public/assets/loading/02.webp" width="100%"></a><br><sub><b>טיימס סקוור</b> · לילה, מסכי LED</sub></td>
    <td width="33%"><a href="public/assets/loading/03.webp"><img src="public/assets/loading/03.webp" width="100%"></a><br><sub><b>גשר ברוקלין</b> · זריחה</sub></td>
    <td width="33%"><a href="public/assets/loading/04.webp"><img src="public/assets/loading/04.webp" width="100%"></a><br><sub><b>סנטרל פארק</b> · בוקר</sub></td>
  </tr>
  <tr>
    <td width="33%"><a href="public/assets/loading/05.webp"><img src="public/assets/loading/05.webp" width="100%"></a><br><sub><b>מידטאון</b> · צהריים</sub></td>
    <td width="33%"><a href="public/assets/loading/06.webp"><img src="public/assets/loading/06.webp" width="100%"></a><br><sub><b>האיסט ריבר</b> · דמדומים</sub></td>
    <td width="33%"><a href="docs/screenshots/galstrike-rooftop.jpg"><img src="docs/screenshots/galstrike-rooftop.jpg" width="100%"></a><br><sub><b>גג במידטאון</b> · יום, חליפת GalStrike</sub></td>
  </tr>
  <tr>
    <td width="33%"><a href="docs/screenshots/galstrike-street.jpg"><img src="docs/screenshots/galstrike-street.jpg" width="100%"></a><br><sub><b>מעבר חצייה בשדרה</b> · אוטובוסים, משאיות וחזיתות חנויות</sub></td>
    <td width="33%" colspan="2"><a href="docs/screenshots/suits-lineup.jpg"><img src="docs/screenshots/suits-lineup.jpg" width="100%"></a><br><sub><b>שורת חליפות</b> · 8 מתוך 10 החליפות, צילומים מתוך המשחק</sub></td>
  </tr>
</table>

## מה זה

GalStrike הוא משחק פעולה בתלת-ממד שרץ בזמן אמת בדפדפן. נעים על אי בסגנון מנהטן שנבנה מקוד על המחשב של השחקן בזמן הטעינה: אלפי בניינים, גגות מאובזרים, פארקים, טיימס סקוור, גשרים, תנועת כלי רכב והולכי רגל. מעל מערכת התנועה יושבת שכבת עולם פתוח (מגדלי מחקר, רובעים, נסיעה מהירה, פריטי איסוף, XP ועץ כישורים), מערכת קרב פנים אל פנים, 8 משימות סיפור ו-21 הישגים.

אין התקנה ואין תוסף. הפרויקט הוא גם הדגמה של פיתוח מבוסס סוכני AI: הקוד נכתב על ידי **סוכני AI** בהכוונת אדם, על בסיס קוד גדול ורגיש לביצועים של כ-53,500 שורות.

> [!TIP]
> **החוויה הטובה ביותר:** Chrome או Edge במחשב שולחני עם כרטיס מסך נפרד. במחשב נייד עם שני כרטיסי מסך, יש להגדיר ל-Chrome את כרטיס הביצועים (NVIDIA Control Panel ← *Manage 3D settings* ← *Program Settings* ← Chrome ← *High-performance NVIDIA processor*). הטעינה הראשונה לוקחת כדקה: העיר נבנית על המחשב שלכם.

## יכולות מרכזיות

**תנועה**
- תנועה על קורים מבוססת פיזיקה: שחרור וזינוק, שרשור נדנודים ושימור תנופה ביניהם.
- ריצה על קירות, נחיתה על שפות ופארקור: נצמדים לכל חזית, רצים עליה וקופצים ממנה ישר לנדנוד.
- משיכה בקור (web-zip) וזינוק לנקודות עיגון מסומנות, ובנוסף דאש באוויר, דחיפת קור מהירה וצלילה עם הראש קדימה.
- חבל קורים (הליכה על חוט בין שתי נקודות) וקלע קורים.
- מערכת אנימציה ייעודית (שלד, הליכה, קליפים ושכבות תנוחה) מניעה דמות עם ריג מלא.

**עיר שנבנית מקוד**
- אי בסגנון מנהטן עם רשת רחובות מתוכננת: ברודוויי, גריניץ' וילג', הרובע הפיננסי, סנטרל פארק והארלם.
- אלפי בניינים עם חזיתות, גגות מאובזרים (מגדלי מים, מיזוג, גינות, אנטנות), חזיתות חנויות, סוככים ושילוט.
- נקודות ציון: טיימס סקוור עם מסכי LED ושלטי חוצות, גרנד סנטרל, גשרים וקו מים עם גדות רחוקות.
- רחובות חיים: תנועה עם לוגיקת צמתים, המוני הולכי רגל ויונים.

**משחק בעולם פתוח**
- 9 רובעים, בכל אחד מגדל מחקר להפעלה. הפעלת מגדל חושפת את הרובע במפה ופותחת את תחנת הרכבת שלו לנסיעה מהירה.
- פשעי רחוב (שוד, אזעקות בנק, מרדפי מכוניות) צצים סביב השחקן.
- קרב פנים אל פנים מול שלושה סוגי אויבים (melee, gunman ו-brute), עם קומבו, התחמקויות, התקפות קורים, הטלות ומכות גמר.
- התקדמות: XP, רמות, עץ כישורים, פריטי איסוף (תרמילים), נקודות ציון ומצב צילום עם פילטרים ומדבקות.
- שמירת התקדמות בדפדפן, תפריט השהיה מלא (מפה, חליפות, כישורים, פריטי איסוף, הגדרות) ותפריט מפתחים (`~`).

**משימות סיפור, הישגים ושיאים**
- 8 משימות סיפור מול ה-*Static Crew*, כנופיה שמשבשת את מגדלי המחקר של העיר, במידטאון, הלס קיטשן, צ'יינה טאון, האפר איסט סייד, הרובע הפיננסי והארלם.
- סוגי מטרות: להגיע לנקודת ציון, להפעיל או לסנכרן מגדל, לעצור פשעים, להביס אויבים, לאסוף תרמילים, לצלם נקודת ציון, ומרוצים מתוזמנים דרך טבעות זוהרות מעל השדרות.
- ניקוד: נקודות על מטרות, בונוס זמן, בונוס בלי פגיעה ונקודות סטייל (קומבו וזמן באוויר), ובסוף דירוג S / A / B / C. הניקוד, הדירוג והזמן הטובים ביותר נשמרים לכל משימה, ו-HUD חי מציג טיימר, נקודות והמטרה הנוכחית.
- 21 הישגים (שניים מהם נסתרים), עם הודעת פתיחה זהובה, צליל ופרס XP.
- שיאים: זמן הכי ארוך באוויר, מהירות שיא, הקומבו הטוב ביותר, זמני מרוץ, מרחק נדנוד, פשעים שנעצרו, אויבים שהובסו וזמן משחק.

**חליפות**
- 10 חליפות שנצבעות מחדש בזמן אמת על ידי shader ב-GPU: בלי טקסטורות נוספות, והחלפה אף פעם לא גורמת לקומפילציה מחדש.
- הסמלים החדשים (ברק, כוכב מחומש, מגן דוד, כור ארק) הם צורות signed distance field שה-shader מצייר ישירות על הגוף, ולכן הם נשארים חדים בכל רזולוציה. הרשימה המלאה ב[חליפות](#חליפות).

**רינדור**
- צינור post-processing ייעודי: מפות צל מדורגות (עד 5 cascades), SSAO, תאורה גלובלית במרחב המסך, השתקפויות במרחב המסך, bloom, TAA, עומק שדה, טשטוש תנועה וקרני אור.
- מצבי שעה קבועים (בוקר, זריחה, יום, שקיעה, דמדומים, לילה, מעונן) וגשם, עם רחובות רטובים ושלוליות.
- שמיים ועננים פרוצדורליים, ערפל פרספקטיבה אווירית עד האופק, וזכוכית חזיתות שמשקפת את השחקן, הרכבים והולכי הרגל.
- עיר בלילה: אלפי מקורות אור מקומיים אמיתיים (פנסי רחוב, מכוניות, חלונות ראווה), שלטי ניאון, אור שנשפך משלטי חוצות וממסכים, ואור העיר על החליפה של הגיבור.

**פלטפורמה וביצועים**
- איכות אוטומטית: בטעינה המשחק קורא את שם כרטיס המסך ואת כמות הזיכרון שהדפדפן מדווח. מחשב עם כרטיס חזק ו-8GB או יותר מקבל את הגרסה המלאה, ומחשבים אחרים מקבלים מצב קל. בדפדפנים שלא מדווחים על זיכרון (Firefox, Safari) קובע שם הכרטיס בלבד. הבדיקה חוזרת בכל טעינה, עד שבוחרים פריסט ידנית.
- רזולוציה דינמית: אם הפריימים איטיים במשך 2 שניות, הרזולוציה הפנימית יורדת בצעדים של 10% (עד 55%) ועולה בחזרה כשיש מרווח.
- חימום shaders: כל תוכנית שהמשחק עשוי לצייר נכנסת לתור לפני הפריים הראשון, כך שחומרים לא מקפיאים את המשחק בפעם הראשונה שהם נכנסים לתמונה.
- תנועת מצלמה חלקה: קלט עכבר גולמי בלי האצה (`unadjustedMovement`), מסנן לקפיצות שגויות של pointer lock ש-Chrome שולח לפעמים ב-Windows, והגדרת *מצלמה חלקה* (כבוי / נמוכה / בינונית / גבוהה) שמרככת את המבט.
- טעינה ראשונה רזה: טקסטורות העיר ב-WebP (מפות צבע באיכות 90, מפות נורמל ונתונים בלי איבוד), כ-81MB בביקור ראשון במקום 102MB. מסך הטעינה מציג התקדמות הורדה חיה, מציע טעינה מחדש אחרי עצירה ארוכה, ומתאושש לבד כשדף שמור מפנה לקבצים מגרסה קודמת.
- כרטיסים עם 16 יחידות טקסטורה (Chrome / Edge ב-Windows דרך ANGLE D3D11, ו-Apple Metal) מתחילים את shaders של תאורת הלילה בגרסה שמתאימה להם, במקום להיכשל בקישור ולקמפל מחדש (שלב ה-shaders ירד מ-27 ל-18 שניות על RTX 4060 בלפטופ).
- תמיכה בבקר משחק (מיפוי סטנדרטי של Xbox / PlayStation), כולל אינטראקציה ב-D-pad.
- מגע וטאבלטים: הפקדים על המסך נדלקים במגע הראשון (ג'ויסטיק צף, גרירה להזזת המצלמה, כפתורי Swing, Jump, Zip, Boost, Dive ו-Parkour, כפתור Use הקשרי ליד מגדלים וסט נפרד לקרב). זום בצביטה וגלילה חסומים, אזורי safe area נשמרים, מסך הפתיחה עובד לאורך ולרוחב, וטלפון במצב אנכי מקבל הודעה לסובב את המכשיר כשמתחילים לשחק. במחשב שולחני אין שום שינוי.
- מצב קל, פועל כברירת מחדל בטאבלטים ובמחשבים בלי כרטיס מסך חזק: טקסטורות עד 1024 פיקסלים, רזולוציית רינדור עד 1x במקום 1.5x, רמת איכות נמוכה וצפיפות אנשים ותנועה נמוכה ב-40%. העיר, המשימות וההתנגשויות נשארות זהות. לטלפונים יש דרגה קלה משלהם: טקסטורות קטנות יותר, בלי פרטים קטנים בקירות ובגגות, ופחות אנשים ומכוניות. אפשר לשנות בהגדרות ← גרפיקה.
- מטמון לעבודה בלי חיבור: אחרי טעינה מלאה אחת המשחק עולה גם בלי אינטרנט. בבדיקה מקומית הביקור הראשון הוריד 87 MB והשני לא הוריד שום קובץ משחק, והטעינה ירדה מ-45 ל-27 שניות. אחרי עדכון יורדים מחדש רק הקבצים שהשתנו.

**שפה, סאונד והגדרות פתיחה**
- ממשק מלא בעברית מימין לשמאל עם פונטים עבריים ארוזים בתוך הבנייה (Secular One לכותרות, Heebo לטקסט). מעבר חי עם המתג EN / עב במסך הפתיחה או בהגדרות. בדפדפן בעברית השפה נבחרת אוטומטית, ו-`?lang=he` / `?lang=en` כופה שפה.
- פסקול מקורי: שכבות אווירה ליום וללילה, ונושאים תזמורתיים לסווינג, לגבורה ולקרב שעוקבים אחרי מה שקורה, צעדים שמסונכרנים לרגליים המונפשות, וסירנות ואזעקות מרחביות.
- מסך פתיחה עם סיבוב קולנועי איטי סביב הגיבור, פאנל סאונד (עוצמה כללית, מוזיקה ואפקטים, השתקה; <kbd>N</kbd> משתיק בתוך המשחק) ובורר שעה ומזג אוויר: יום, בוקר, שקיעה, דמדומים, לילה או גשם.

## ארכיטקטורה

![Architecture](docs/showcase/architecture.png)

`src/main.js` יוצר את ה-renderer של WebGL2, את הסצנה ואת המצלמה, ומחבר חמש קבוצות מודולים דרך חוזים קצרים שמתועדים בראש הקובץ. `world/` בונה את העיר פרוצדורלית בזמן הטעינה וחושף שאילתות `raycast` ו-`groundHeight` שנשענות על רשת התנגשויות שמשקפת בדיוק את הגיאומטריה המרונדרת. `player/` מריץ את מכונת המצבים של התנועה ב-120 Hz substeps ומזין את שכבת האנימציה. `render/` אחראי לתאורה, לצללים המדורגים, לשמיים ולשרשרת ה-post-processing. `game/systems/` ו-`game/combat/` נטענים בעצלתיים אחרי הפריימים הראשונים ומתחברים ללולאה דרך `ctx.systems`; `ui/` מצייר מעל הכל את ה-HUD, התפריטים ופקדי המגע.

### זרימה

<div dir="ltr" align="left">

```mermaid
flowchart LR
  subgraph Boot
    HTML[index.html<br/>loading screen] --> MAIN[src/main.js]
  end
  MAIN --> WORLD[world/<br/>procedural city · traffic · crowds]
  MAIN --> PLAYER[player/<br/>traversal · animation · webs]
  MAIN --> RENDER[render/<br/>pipeline · shadows · sky · lighting]
  MAIN --> SYS[game/systems/<br/>towers · crimes · suits · save · audio]
  MAIN --> COMBAT[game/combat/<br/>enemies · moves · FX]
  SYS --> UI[ui/<br/>HUD · pause menu · start screen]
  MAIN -. each frame .-> LOOP((player → world → lighting<br/>→ HUD → systems → render))
```

</div>

**צינור הפריים** (מתוך `src/render/pipeline.js`): סצנה (HDR, עם jitter) ← שמיים (חצי רזולוציה) ← AO (N8AO) ← הרכבה (שמיים ופרספקטיבה אווירית) ← TAA ← עומק שדה ← טשטוש תנועה ← bloom ← שלב סופי (סטייה כרומטית, חידוד, ACES, תיקון צבע, וינייטה, dither) ← מסך.

| מודול | קבצים | שורות | תפקיד |
|---|---:|---:|---|
| `src/world/` | 52 | 32,057 | פריסת העיר, בניינים, חזיתות, גגות, טיימס סקוור, פארקים, גשרים, קו מים, שילוט, התנגשויות, תנועה והולכי רגל |
| `src/player/` | 21 | 8,611 | מכונת מצבי התנועה, פיזיקת חבל, ויזואליה של קורים, מצלמה, קלט, ריג אנימציה והליכה |
| `src/game/` | 29 | 6,763 | מערכות העולם הפתוח (מגדלים, פשעים, משימות, הישגים, חליפות, התקדמות, שמירה, סאונד, מצב צילום) וקרב |
| `src/ui/` | 20 | 4,011 | HUD, מפה מוקטנת, עמודי תפריט ההשהיה, מסך פתיחה, i18n, פקדי מגע |
| `src/render/` | 14 | 4,875 | צינור post-processing, צללים מדורגים, שמיים ועננים, שעות היום, פריסטים של איכות, חימום shaders |
| `src/` (שורש) | 3 | 491 | `main.js` (renderer, לולאה, רזולוציה דינמית), `shots.js` (תנוחות מצלמה דטרמיניסטיות לצילומים) ו-`sw.template.js` (מטמון לא מקוון) |

## פרמטרים טכניים

| פרמטר | ערך |
|---|---|
| קוד מקור | 139 קבצים ב-`src/` (137 מודולי JavaScript ES, 2 קובצי CSS), 56,808 שורות |
| תלויות זמן ריצה | `three` ^0.186.0, `n8ao` ^2.0.1, `@fontsource/secular-one`, `@fontsource-variable/heebo` |
| בנייה | Vite ^8.3.0, `build.target: esnext`; נתיב בסיס `/galstrike/` כש-`GH_PAGES=1` |
| Node.js (בנייה מקומית) | 20.19+ או 22.12+; ה-CI בונה על Node 22 |
| API גרפי | WebGL2, reversed depth buffer, מישור רחוק של המצלמה ב-150 ק"מ, pixel ratio מוגבל ל-1.5 (‏1 במצב קל) |
| גודל העולם | אי של כ-6.8 × 1.45 ק"מ, צירים במטרים |
| פיזיקת תנועה | 120 Hz substeps, כבידה 24 מ'/ש², מהירות מקסימלית 45 מ'/ש; חבל קורים באורך 6 עד 120 מ', שיפוע מרבי 30° |
| התנגשויות | פרימיטיבים של תיבה, גליל/חרוט קטום, רמפה ושדה גבהים ברשת XZ אחידה, עם מעבר 2D DDA; תואם לגיאומטריה המרונדרת בפחות מ-2 ס"מ |
| פריסטים של צללים | נמוך: 2 cascades, ‏1024², ‏500 מ' · בינוני: 3 cascades, ‏2048², ‏900 מ' · גבוה: 5 cascades, ‏2048², ‏3,000 מ' ועוד cascade של 2048² לדמות |
| פריסטים של איכות | 3 (`low`, `med`, `high`), נבחרים אוטומטית לפי מחרוזת ה-renderer של ה-GPU; אפשר לכפות עם `?q=` |
| רזולוציה דינמית | חלון מדידה של 2 ש', צעדים של 10% בין 55% ל-100%, המתנה של 4 ש' בין שינויים |
| איחוד draw calls | רשתות סטטיות לכל אריח מאוחדות ל-super-tiles של 512 מ' עם סט באפרים משותף |
| נכסים | 88 קבצים, כ-121MB: טקסטורות העיר 47MB (45 קבצים), נתוני NPC ‏12MB, ‏`vehicles.glb` ‏8.1MB, מודל הדמות 9.9MB, מודל האויב 3.5MB, טקסטורות דמויות 29MB, סאונד 8.0MB, תמונות טעינה 1.2MB |
| סאונד | Web Audio API; 4 ערוצי מוזיקה מסונכרנים (72 BPM × 64 תיבות, 213 ש' כל אחד, OGG ב-44.1kHz), 4 sprites של אפקטים עם 41 הגדרות צליל, לולאות מרחביות ב-HRTF |
| שמירה | אובייקט JSON יחיד ב-`localStorage`, כתיבה עם debounce; קובצי המשחק ב-CacheStorage דרך service worker |
| קלט | מקלדת ועכבר (Pointer Lock), Gamepad API (מיפוי סטנדרטי), מגע |
| אחסון | GitHub Pages דרך GitHub Actions ‏(`actions/deploy-pages@v4`) בכל push ל-`main` |
| תמיכת דפדפנים | כל דפדפן עם WebGL2; מומלץ Chrome או Edge במחשב שולחני עם כרטיס מסך נפרד |

## החלטות הנדסיות

- **העיר נבנית בזמן הטעינה ולא נשלחת כרשת מוכנה** ← האי, הבניינים והגגות נוצרים מקוד ומפריסה עם seed, כך שההורדה מצטמצמת לטקסטורות ולכמה מודלים. המחיר: הטעינה הראשונה לוקחת כדקה על המחשב של השחקן.
- **ההתנגשויות נבנות מאותן קריאות שמייצרות את המשולשים** ← כל גוף מוצק נרשם כפרימיטיב מדויק ברגע שהגיאומטריה שלו נוצרת, כך שנקודות עיגון, ריצה על קירות ועמידה תואמים למה שרואים במסך. המחיר: כל אלמנט חדש בעולם חייב לרשום את ההתנגשות של עצמו.
- **צללים מדורגים דרך החלפה גלובלית של shader chunks** ← כל החומרים המובנים עם תאורה מקבלים CSM בלי הגדרה פר חומר. המחיר: אסור להוסיף אור כיווני נוסף שמטיל צל לפני אורות ה-CSM.
- **איחוד super-tiles במקום `BatchedMesh`** ← ה-multi-draws של `BatchedMesh` תקעו את תהליך ה-GPU ב-Chrome/ANGLE (כ-2 fps), ולכן אריחים חולקים באפרים מאוחדים ומצוירים בקריאה אחת כשהמצב שלהם זהה. המחיר: הגיאומטריות הגדולות ביותר נשארות פר אריח כדי לרסן את שיא צריכת הזיכרון.
- **חימום shaders לפני הפריים הראשון** ← התוכניות מקושרות במקביל על תהליכוני הדרייבר (`KHR_parallel_shader_compile`) במקום להקפיא את המשחק ל-0.2 עד 6 שניות בשימוש הראשון. המחיר: מסך טעינה ארוך יותר.
- **גרסת shader מותאמת לכרטיסים עם 16 יחידות** ← תאורת העיר בלילה מוסיפה שלושה samplers לכל חומר מואר; בכרטיסים שיש להם רק 16 יחידות, ה-sampler של צללי אורות העיר מוסר מראש ולא אחרי קישור שנכשל. המחיר: בלי צללים לאורות העיר בכרטיסים האלה (האורות עצמם נשארים).
- **טעינה עצלה של מערכות המשחק והקרב** ← העולם הפתוח והקרב נטענים אחרי הפריימים הראשונים, ותקלה בהם אף פעם לא חוסמת את התנועה. המחיר: מסך הטעינה מחכה להם לפני שהוא נעלם.

## חליפות

בוחרים חליפה ב-**Pause ← Suits** או ממסך הפתיחה.

| חליפה | מראה | סמל / פרט |
|---|---|---|
| ⚡ **GalStrike Suit** | שחור מט עם קווי קורים בטורקיז ניאון זוהר | ברק זוהר, חליפת החתימה |
| 🇮🇱 **Israel Suit** | לבן של הדגל וכחול עמוק | מגן דוד על החזה והגב |
| ⭐ **Captain America Suit** | כחול כהה ואדום | כוכב לבן |
| 🔴 **Iron Man Suit** | אדום עז ומתכת זהב | כור ארק זוהר |
| **Classic Suit** | אדום בהיר וכחול מלכותי | רשת קורים שחורה ובולטת |
| **Stealth Suit** | גרפיט מט | העדשות זוהרות בירוק |
| **Scarlet Suit** | ארגמן עמוק עם פאנלים שחורים | סמל עכביש שחור |
| **Advanced Suit** | אדום / כחול כהה / לבן | חליפת ברירת המחדל |
| **Iron Spider** | שריון ארגמן וזהב | נפתחת ברמה 5 |
| **Symbiote Suit** | שחור רטוב עם סמל לבן | ורידים פרוצדורליים, קורים שחורים וכבדים |

## שליטה

| פעולה | ⌨️ מקלדת ועכבר | 🎮 בקר (Xbox / PlayStation) |
|---|---|---|
| תנועה | <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> | סטיק שמאלי |
| מצלמה | עכבר (לחיצה על המשחק לוכדת אותו) | סטיק ימני |
| נדנוד על קור (החזקה) | כפתור ימני בעכבר | <kbd>R2</kbd> / <kbd>RT</kbd> (באוויר) |
| קפיצה (החזקה = קפיצה טעונה) | <kbd>Space</kbd> | <kbd>A</kbd> / <kbd>✕</kbd> |
| פארקור וריצה על קירות | <kbd>Shift</kbd> | <kbd>R2</kbd> על הקרקע או על קירות |
| משיכה בקור / זינוק לנקודה | <kbd>E</kbd> או גלגלת העכבר | <kbd>L2</kbd> + <kbd>R2</kbd>, או <kbd>Y</kbd> / <kbd>△</kbd> |
| דחיפת קור מהירה (באוויר) | <kbd>Q</kbd> | <kbd>L1</kbd> / <kbd>LB</kbd> |
| צלילה / ירידה | <kbd>C</kbd> או <kbd>Ctrl</kbd> | <kbd>B</kbd> / <kbd>◯</kbd> |
| חבל קורים (בעמידה על שפה) | <kbd>T</kbd> | — |
| אינטראקציה (הפעלת מגדל, החזקה) | <kbd>F</kbd> | D-pad <kbd>▲</kbd>, או <kbd>X</kbd> / <kbd>▢</kbd> מחוץ לקרב |
| תפריט השהיה / מפה | <kbd>Esc</kbd> / <kbd>M</kbd> | <kbd>Start</kbd> / <kbd>Select</kbd> |
| מסך עזרה | <kbd>H</kbd> | — |
| השתקה / ביטול השתקה | <kbd>N</kbd> | — |

> [!NOTE]
> **בקר משחק:** יש לחבר אותו לפני פתיחת המשחק ואז ללחוץ על כפתור כלשהו. דפדפנים חושפים בקר רק אחרי הקלט הראשון שלו.

## הרצה מקומית

**דרישות:** [Node.js](https://nodejs.org) ‏20.19+ או 22.12+, ודפדפן עם WebGL2 (מומלץ Chrome או Edge במחשב שולחני).

<div dir="ltr" align="left">

```bash
git clone https://github.com/galasulin/galstrike.git
cd galstrike
npm install
npm run dev        # http://127.0.0.1:5173
```

```bash
npm run build      # production build in dist/
npm run preview    # serve the build on http://127.0.0.1:4173
```

</div>

<details>
<summary><b>פרמטרים שימושיים בכתובת</b></summary>

| פרמטר | השפעה |
|---|---|
| `?q=low` · `?q=med` · `?q=high` | כפיית פריסט גרפי |
| `?notitle` | דילוג על מסך הפתיחה |
| `?lang=he` · `?lang=en` | כפיית שפת הממשק |
| `?nodynres` | כיבוי הרזולוציה הדינמית |
| `?lite=1` · `?lite=2` · `?lite=0` | מצב קל, דרגת הטלפון, או בלי שניהם |
| `?nosw` | הסרת המטמון הלא מקוון וטעינה מהרשת |
| `?newgame` | מחיקת ההתקדמות השמורה |
| `?fresh` | בלי שחזור המיקום האחרון של השחקן |
| `?dev` | הפעלת תפריט המפתחים (`~`) בבנייה לייצור |

</details>

<details>
<summary><b>פתרון תקלות</b></summary>

- **מסך שחור או FPS נמוך מאוד:** פותחים `chrome://gpu` ובודקים את `GL_RENDERER`. אם כתוב Intel במחשב נייד עם כרטיס NVIDIA או AMD, מעבירים את Chrome לכרטיס הביצועים (ראו הטיפ למעלה) ומפעילים את Chrome מחדש לגמרי.
- **מצלמה מהירה מדי:** Pause ← Settings ← Mouse Sensitivity, או הורדת ה-DPI של העכבר ל-800 עד 1600.
- **גמגומים:** הורדת Pause ← Settings ← Render Resolution, או בחירת הפריסט Low.
- **המשחק נסגר או הלשונית קורסת:** מפעילים Pause ← Settings ← Graphics ← Lite Mode. מחשב נייד עם 8GB זיכרון וכרטיס מסך חזק מתחיל באיכות מלאה, וזה עלול להיות יותר מדי בשבילו.

</details>

## מפת דרכים

- [x] כפתור אינטראקציה בבקר (הפעלת מגדלים)
- [x] פקדי מגע לטלפונים ולטאבלטים
- [ ] עוד חליפות ויכולות חליפה
- [x] משימות סיפור עם מטרות וניקוד
- [x] הישגים ושיאים
- [x] ממשק מלא בעברית (RTL, ‏Secular One ו-Heebo)
- [ ] טבלאות מובילים

## מבנה הריפו

<div dir="ltr" align="left">

```text
galstrike/
├─ index.html                 # loading screen + entry
├─ vite.config.js             # base path for GitHub Pages, offline-cache build step
├─ package.json
├─ public/assets/             # character / enemy models, city textures, NPC data, audio, fonts, loading stills
├─ src/
│  ├─ main.js                 # renderer, scene, main loop, dynamic resolution
│  ├─ sw.template.js          # offline cache (service worker)
│  ├─ shots.js                # deterministic camera poses for captures
│  ├─ world/                  # procedural Manhattan (layout, city, buildings, rooftops, collision, npc/ …)
│  ├─ player/                 # traversal/, anim/, input, camera, webs
│  ├─ render/                 # pipeline, csm, sky, lighting, quality, warmup
│  ├─ game/systems/           # towers, crimes, missions, achievements, suits, progression, save, audio …
│  ├─ game/combat/            # combat loop, enemies, moves, FX
│  └─ ui/                     # hud, i18n, touch, menus/ (pause, map, suits, settings, title …)
├─ docs/screenshots/          # README captures and the swing animation
└─ .github/workflows/pages.yml
```

</div>

## פרטיות והיקף

- המשחק רץ כולו בדפדפן. אין שרת ואין חשבון משתמש; ההתקדמות וההגדרות נשמרות רק ב-`localStorage` של השחקן עצמו, וקובצי המשחק נשמרים במטמון הדפדפן.
- כל הנכסים, כולל הפונטים, מוגשים מאותו מקור. הפונטים העבריים נארזים מ-npm ואף פעם לא נטענים מ-CDN.
- הגרסה שבאוויר היא הדגמה טכנית ללא מטרה מסחרית.

## רישיון והבהרה

הקוד פתוח לצפייה בלבד. ראו [LICENSE](LICENSE). אין שימוש מסחרי או הפצה מחדש ללא אישור בכתב.

<div dir="ltr" align="left">

This is an **unofficial, non-commercial fan project**, made only as a technical demonstration. It is not affiliated with, endorsed by or sponsored by Marvel, Disney, Sony or Insomniac Games. Spider-Man, Captain America, Iron Man and all related names, characters and likenesses are trademarks and copyrighted material of their respective owners, and no rights to them are claimed. The bundled fonts are licensed under the SIL Open Font License (see `public/assets/ui/fonts/`).

</div>

</div>

---

<div align="center"><b>Built by <a href="https://github.com/galasulin">Gal Asulin</a>, IT Manager</b></div>
