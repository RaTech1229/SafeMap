# SafeMap

**Live site:** https://safemap.ratocrisaaron.workers.dev

A community flood and incident reporting map for La Castellana, Negros Occidental.
Student project. It is not a rescue service. In an emergency, call 911.

## Features
- Residents report incidents with a location and an optional photo
- Administrators verify, reject, or ask for corrections
- Everyone can see verified reports on a map, and confirm that an incident is still happening
- Residents see a number in the menu when their report is reviewed
- Administrators see similar reports nearby, so they can spot duplicates
- A public statistics page with totals by category and month
- English and Hiligaynon (translations are in `js/hiligaynon.js`)
- Can be added to a phone's home screen and opened like an app

## Built with
HTML, CSS, JavaScript, Leaflet, OpenStreetMap, and Supabase

## Run it locally
1. Clone this repository and open the folder in VS Code
2. Create a free Supabase project and run the files in the `database` folder in SQL Editor, in number order
3. Put your project URL and publishable key in `js/supabase.js`
4. Open `index.html` with Live Server

## Security
Row Level Security in the database controls who can read and change data.
Never add a secret or service_role key to this repository.