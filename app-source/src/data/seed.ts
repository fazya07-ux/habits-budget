export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
] as const;

export const DOW = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

export const SEED_H: {
  habits: Record<string, string[]>;
  checks: Record<string, Record<string, number[]>>;
} = {
  "habits": {
    "2026-06": [
      "Gym for 45 Minutes",
      "Read 10 pages of Nonfiction",
      "Read 3 Pages of Quran",
      "Drink 8 glasses of water",
      "Write in a journal",
      "Plan next day's schedule",
      "Namaj 5 waqt",
      "CA study ( 1 hour)",
      "CA study ( 2 hour)",
      "CA study ( 3 hour)",
      "Learn Python",
      "Learn Power Bi",
      "Learn Excel",
      "8 hours of sleep",
      "No social media in the home"
    ],
    "2026-07": [
      "Gym for 45 Minutes",
      "Read 10 pages of Nonfiction",
      "Read 3 Pages of Quran",
      "Drink 8 glasses of water",
      "Write in a journal",
      "Plan next day's schedule",
      "No Facebook",
      "CA study ( 1 hour)",
      "CA study ( 2 hour)",
      "CA study ( 3 hour)",
      "Learn Python",
      "Learn Power Bi",
      "Learn Excel",
      "8 hours of sleep",
      "No social media in the home"
    ],
    "2026-08": [
      "Gym for 45 Minutes",
      "Read 10 pages of Nonfiction",
      "Read 3 Pages of Quran",
      "Drink 8 glasses of water",
      "Write in a journal",
      "Plan next day's schedule",
      "No Facebook",
      "CA study ( 1 hour)",
      "CA study ( 2 hour)",
      "CA study ( 3 hour)",
      "Learn Python",
      "Learn Power Bi",
      "Learn Excel",
      "8 hours of sleep",
      "Use mobile less than 3 hours"
    ],
    "2026-09": [
      "Gym for 45 Minutes",
      "Read 10 pages of Nonfiction",
      "Read 3 Pages of Quran",
      "Drink 8 glasses of water",
      "Write in a journal",
      "Plan next day's schedule",
      "No Facebook",
      "CA study ( 1 hour)",
      "CA study ( 2 hour)",
      "CA study ( 3 hour)",
      "Learn Python",
      "Learn Power Bi",
      "Learn Excel",
      "8 hours of sleep",
      "Use mobile less than 3 hours"
    ],
    "2026-10": [
      "Gym for 45 Minutes",
      "Read 10 pages of Nonfiction",
      "Read 3 Pages of Quran",
      "Drink 8 glasses of water",
      "Write in a journal",
      "Plan next day's schedule",
      "No Facebook",
      "CA study ( 1 hour)",
      "CA study ( 2 hour)",
      "CA study ( 3 hour)",
      "Learn Python",
      "Learn Power Bi",
      "Learn Excel",
      "8 hours of sleep",
      "Use mobile less than 3 hours"
    ],
    "2026-11": [
      "Gym for 45 Minutes",
      "Read 10 pages of Nonfiction",
      "Read 3 Pages of Quran",
      "Drink 8 glasses of water",
      "Write in a journal",
      "Plan next day's schedule",
      "No Facebook",
      "CA study ( 1 hour)",
      "CA study ( 2 hour)",
      "CA study ( 3 hour)",
      "Learn Python",
      "Learn Power Bi",
      "Learn Excel",
      "8 hours of sleep",
      "Use mobile less than 3 hours"
    ],
    "2026-12": [
      "Gym for 45 Minutes",
      "Read 10 pages of Nonfiction",
      "Read 3 Pages of Quran",
      "Drink 8 glasses of water",
      "Write in a journal",
      "Plan next day's schedule",
      "No Facebook",
      "CA study ( 1 hour)",
      "CA study ( 2 hour)",
      "CA study ( 3 hour)",
      "Learn Python",
      "Learn Power Bi",
      "Learn Excel",
      "8 hours of sleep",
      "Use mobile less than 3 hours"
    ]
  },
  "checks": {}
};

export const SEED_B = {
  "txns": [],
  "cats": {
    "inc": [
      "Ahad",
      "Freelance",
      "Side Income",
      "KPMG"
    ],
    "out": [
      "Personal Expense",
      "Home",
      "Firm",
      "Mahu",
      "Miscellaneous",
      "Bike",
      "CA"
    ]
  },
  "rate": 90,
  "goals": [
    {
      "name": "Cash",
      "planned": "",
      "acquired": "",
      "year": "",
      "note": "",
      "usd": false
    },
    {
      "name": "Brac",
      "planned": "",
      "acquired": "",
      "year": "",
      "note": "",
      "usd": false
    },
    {
      "name": "iHarvest",
      "planned": "",
      "acquired": "",
      "year": "",
      "note": "",
      "usd": false
    },
    {
      "name": "Receivables",
      "planned": "",
      "acquired": "",
      "year": "",
      "note": "",
      "usd": false
    },
    {
      "name": "Payables",
      "planned": "",
      "acquired": "",
      "year": "",
      "note": "",
      "usd": false
    },
    {
      "name": "Dollar",
      "planned": "",
      "acquired": "",
      "year": "",
      "note": "",
      "usd": true
    }
  ],
  "inv": {
    "title": "",
    "start": "",
    "planned": "",
    "pays": []
  }
};
