ABOUT:

User clicks a button to see the synopsis on a Bible book. The user may decide to read the synopsis and verses side by side. 
This json file contains the synopsis for every Bible book that's matched. May contain HTML in synopsis.

~~

REGULAR EXPRESSION for adding links to .json:

Find: (.*?)"titleMatch":"(.*?)"(.*?), "https://quizlet(.*?)

Replace: $1"titleMatch":"$2"$3, "https://www.youtube.com/results?search_query=$2+sermon", "https://quizlet$4