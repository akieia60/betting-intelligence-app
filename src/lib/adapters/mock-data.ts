// Comprehensive mock data that matches SportsData.io API structure
export const mockMLBGames = [
  {
    GameID: 20240824001,
    Season: 2024,
    SeasonType: 1,
    Day: "2024-08-24",
    DateTime: "2024-08-24T19:05:00",
    Status: "Scheduled",
    HomeTeam: "NYY",
    AwayTeam: "BOS",
    HomeTeamScore: undefined,
    AwayTeamScore: undefined,
    Stadium: "Yankee Stadium",
    Channel: "ESPN",
    Weather: {
      Temperature: 78,
      Humidity: 65,
      WindSpeed: 8,
      WindDirection: "SW",
      Condition: "Clear"
    }
  },
  {
    GameID: 20240824002,
    Season: 2024,
    SeasonType: 1,
    Day: "2024-08-24",
    DateTime: "2024-08-24T22:10:00",
    Status: "Scheduled",
    HomeTeam: "LAD",
    AwayTeam: "SF",
    HomeTeamScore: undefined,
    AwayTeamScore: undefined,
    Stadium: "Dodger Stadium",
    Channel: "FOX",
    Weather: {
      Temperature: 82,
      Humidity: 45,
      WindSpeed: 12,
      WindDirection: "W",
      Condition: "Clear"
    }
  },
  {
    GameID: 20240824003,
    Season: 2024,
    SeasonType: 1,
    Day: "2024-08-24",
    DateTime: "2024-08-24T20:10:00",
    Status: "Scheduled",
    HomeTeam: "HOU",
    AwayTeam: "TEX",
    HomeTeamScore: undefined,
    AwayTeamScore: undefined,
    Stadium: "Minute Maid Park",
    Channel: "MLBN"
  }
];

export const mockMLBPlayers = [
  {
    PlayerID: 1001,
    Name: "Aaron Judge",
    Team: "NYY",
    Position: "OF",
    Jersey: 99,
    Height: "6'7\"",
    Weight: 282,
    Status: "Active"
  },
  {
    PlayerID: 1002,
    Name: "Mookie Betts",
    Team: "LAD",
    Position: "OF",
    Jersey: 50,
    Height: "5'9\"",
    Weight: 180,
    Status: "Active"
  },
  {
    PlayerID: 1003,
    Name: "Jose Altuve",
    Team: "HOU",
    Position: "2B",
    Jersey: 27,
    Height: "5'6\"",
    Weight: 166,
    Status: "Active"
  },
  {
    PlayerID: 1004,
    Name: "Rafael Devers",
    Team: "BOS",
    Position: "3B",
    Jersey: 11,
    Height: "6'0\"",
    Weight: 240,
    Status: "Active"
  }
];

export const mockMLBStats = [
  {
    PlayerID: 1001,
    Name: "Aaron Judge",
    Team: "NYY",
    Position: "OF",
    Games: 145,
    AtBats: 525,
    Runs: 122,
    Hits: 158,
    Doubles: 28,
    Triples: 1,
    HomeRuns: 58,
    RunsBattedIn: 144,
    StolenBases: 16,
    BattingAverage: 0.301,
    OnBasePercentage: 0.425,
    SluggingPercentage: 0.701
  },
  {
    PlayerID: 1002,
    Name: "Mookie Betts",
    Team: "LAD",
    Position: "OF",
    Games: 142,
    AtBats: 520,
    Runs: 117,
    Hits: 155,
    Doubles: 32,
    Triples: 3,
    HomeRuns: 35,
    RunsBattedIn: 107,
    StolenBases: 16,
    BattingAverage: 0.298,
    OnBasePercentage: 0.372,
    SluggingPercentage: 0.579
  }
];

export const mockNFLGames = [
  {
    GameID: 20240824101,
    Season: 2024,
    SeasonType: 1,
    Week: 1,
    Day: "2024-08-24",
    DateTime: "2024-08-24T20:20:00",
    Status: "Scheduled",
    HomeTeam: "BUF",
    AwayTeam: "MIA",
    HomeTeamScore: undefined,
    AwayTeamScore: undefined,
    Stadium: "Highmark Stadium",
    Channel: "NBC",
    Weather: {
      Temperature: 45,
      Humidity: 60,
      WindSpeed: 15,
      WindDirection: "NW",
      Condition: "Cloudy"
    }
  },
  {
    GameID: 20240824102,
    Season: 2024,
    SeasonType: 1,
    Week: 1,
    Day: "2024-08-24",
    DateTime: "2024-08-24T16:25:00",
    Status: "Scheduled",
    HomeTeam: "KC",
    AwayTeam: "LV",
    HomeTeamScore: undefined,
    AwayTeamScore: undefined,
    Stadium: "Arrowhead Stadium",
    Channel: "CBS"
  }
];

export const mockNFLPlayers = [
  {
    PlayerID: 2001,
    Name: "Josh Allen",
    Team: "BUF",
    Position: "QB",
    Jersey: 17,
    Height: "6'5\"",
    Weight: 237,
    Status: "Active"
  },
  {
    PlayerID: 2002,
    Name: "Tyreek Hill",
    Team: "MIA",
    Position: "WR",
    Jersey: 10,
    Height: "5'10\"",
    Weight: 185,
    Status: "Active"
  },
  {
    PlayerID: 2003,
    Name: "Patrick Mahomes",
    Team: "KC",
    Position: "QB",
    Jersey: 15,
    Height: "6'3\"",
    Weight: 230,
    Status: "Active"
  }
];

export const mockNBAGames = [
  {
    GameID: 20240824201,
    Season: 2024,
    SeasonType: 1,
    Day: "2024-08-24",
    DateTime: "2024-08-24T21:00:00",
    Status: "Scheduled",
    HomeTeam: "LAL",
    AwayTeam: "BOS",
    HomeTeamScore: undefined,
    AwayTeamScore: undefined,
    Stadium: "Crypto.com Arena",
    Channel: "TNT"
  },
  {
    GameID: 20240824202,
    Season: 2024,
    SeasonType: 1,
    Day: "2024-08-24",
    DateTime: "2024-08-24T22:30:00",
    Status: "Scheduled",
    HomeTeam: "GSW",
    AwayTeam: "DAL",
    HomeTeamScore: undefined,
    AwayTeamScore: undefined,
    Stadium: "Chase Center",
    Channel: "ESPN"
  }
];

export const mockNBAPlayers = [
  {
    PlayerID: 3001,
    Name: "LeBron James",
    Team: "LAL",
    Position: "SF",
    Jersey: 6,
    Height: "6'9\"",
    Weight: 250,
    Status: "Active"
  },
  {
    PlayerID: 3002,
    Name: "Jayson Tatum",
    Team: "BOS",
    Position: "SF",
    Jersey: 0,
    Height: "6'8\"",
    Weight: 210,
    Status: "Active"
  },
  {
    PlayerID: 3003,
    Name: "Stephen Curry",
    Team: "GSW",
    Position: "PG",
    Jersey: 30,
    Height: "6'2\"",
    Weight: 185,
    Status: "Active"
  },
  {
    PlayerID: 3004,
    Name: "Luka Dončić",
    Team: "DAL",
    Position: "PG",
    Jersey: 77,
    Height: "6'7\"",
    Weight: 230,
    Status: "Active"
  }
];

// Mock edge calculations with realistic scores
export const mockEdgeData = {
  mlb: [
    {
      PlayerID: 1001,
      Name: "Aaron Judge",
      Team: "NYY",
      Position: "OF",
      EdgeScore: 0.89,
      Components: {
        pitchMatchEdge: 0.85,
        recentForm: 0.78,
        environment: 0.92,
        slotVulnerability: 0.71
      },
      BestProp: "Home Runs",
      Confidence: 0.87,
      GameTime: "7:05 PM"
    },
    {
      PlayerID: 1002,
      Name: "Mookie Betts",
      Team: "LAD",
      Position: "OF",
      EdgeScore: 0.78,
      Components: {
        pitchMatchEdge: 0.72,
        recentForm: 0.85,
        environment: 0.68,
        slotVulnerability: 0.82
      },
      BestProp: "Total Bases",
      Confidence: 0.75,
      GameTime: "10:10 PM"
    }
  ],
  nfl: [
    {
      PlayerID: 2001,
      Name: "Josh Allen",
      Team: "BUF",
      Position: "QB",
      EdgeScore: 0.85,
      Components: {
        roleUsage: 0.88,
        opponentWeakness: 0.82,
        environment: 0.75,
        recentForm: 0.89
      },
      BestProp: "Passing Yards",
      Confidence: 0.83,
      GameTime: "8:20 PM"
    },
    {
      PlayerID: 2002,
      Name: "Tyreek Hill",
      Team: "MIA",
      Position: "WR",
      EdgeScore: 0.76,
      Components: {
        roleUsage: 0.79,
        opponentWeakness: 0.73,
        environment: 0.68,
        recentForm: 0.84
      },
      BestProp: "Receiving Yards",
      Confidence: 0.74,
      GameTime: "1:00 PM"
    }
  ],
  nba: [
    {
      PlayerID: 3004,
      Name: "Luka Dončić",
      Team: "DAL",
      Position: "PG",
      EdgeScore: 0.82,
      Components: {
        minutesUsage: 0.88,
        roleUsage: 0.89,
        opponentWeakness: 0.76,
        environment: 0.75
      },
      BestProp: "Points + Assists",
      Confidence: 0.81,
      GameTime: "9:00 PM"
    }
  ]
};

