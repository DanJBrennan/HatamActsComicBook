export interface StoryPagePlan {
  titleSuffix: string;
  panelDescriptions: [string, string];
  panelSpeakers: [string, string];
}

export interface StoryBlockPlan {
  englishTitle: string;
  hatamTitle: string;
  scriptureRange: string;
  overview: string;
  goal: string;
  layoutStrategy: string;
  pages: StoryPagePlan[];
}

export const storyBlocks: StoryBlockPlan[] = [
  {
    englishTitle: "The Promise and the Ascension",
    hatamTitle: "The Promise and the Ascension",
    scriptureRange: "Acts 1:1-11",
    overview:
      "Luke opens Acts by showing the risen Jesus instructing his followers, promising the Holy Spirit, and ascending into heaven.",
    goal:
      "Establish the theological mission of Acts: Jesus reigns, the Spirit is coming, and the disciples are called to witness to the ends of the earth.",
    layoutStrategy:
      "Use upward motion, strong teacher-to-disciples staging, and clear emotional transition from instruction to wonder.",
    pages: [
      {
        titleSuffix: "Commission",
        panelDescriptions: [
          "Jesus teaches his disciples after the resurrection, speaking about the kingdom of God and the coming Holy Spirit in a Hatam mountain-valley setting.",
          "The disciples ask whether the kingdom will be restored to Israel, and Jesus redirects them toward Spirit-empowered witness."
        ],
        panelSpeakers: ["Narrator", "Jesus"]
      },
      {
        titleSuffix: "Ascension",
        panelDescriptions: [
          "Jesus rises from their sight while the disciples look upward in awe and confusion, with strong vertical composition and open sky.",
          "Two heavenly messengers tell the disciples that Jesus will return, anchoring the scene with wonder, hope, and forward motion."
        ],
        panelSpeakers: ["Narrator", "Heavenly Messengers"]
      }
    ]
  },
  {
    englishTitle: "Waiting, Prayer, and Matthias",
    hatamTitle: "Waiting, Prayer, and Matthias",
    scriptureRange: "Acts 1:12-26",
    overview:
      "The disciples return to Jerusalem, devote themselves to prayer, and restore the Twelve by choosing Matthias.",
    goal:
      "Show a faithful, united community preparing for mission under God's guidance.",
    layoutStrategy:
      "Treat this as a quieter preparation sequence with intimate interior scenes and a solemn decision-making atmosphere.",
    pages: [
      {
        titleSuffix: "Upper Room",
        panelDescriptions: [
          "The disciples gather in the upper room with the women and Mary, praying together with unity, expectancy, and humility.",
          "Peter stands among the gathered believers and explains why Judas must be replaced, grounding the decision in Scripture."
        ],
        panelSpeakers: ["Narrator", "Peter"]
      },
      {
        titleSuffix: "Matthias Chosen",
        panelDescriptions: [
          "Two candidates are set forward before the praying community, and the group seeks God's direction with seriousness and trust.",
          "The lot falls to Matthias, and he is numbered with the eleven apostles in a scene of solemn affirmation and restored witness."
        ],
        panelSpeakers: ["Narrator", "Narrator"]
      }
    ]
  },
  {
    englishTitle: "Pentecost and the Birth of the Church",
    hatamTitle: "Pentecost and the Birth of the Church",
    scriptureRange: "Acts 2:1-47",
    overview:
      "The Holy Spirit comes with power, Peter proclaims the risen Christ, and a new Spirit-filled community is formed.",
    goal:
      "Present Pentecost as a decisive turning point where Jesus' promise is fulfilled and the church is born in power.",
    layoutStrategy:
      "Give this block spectacle, crowd motion, and a strong shift from wonder to preaching to joyful communal life.",
    pages: [
      {
        titleSuffix: "Fire and Wind",
        panelDescriptions: [
          "The believers are gathered when the Spirit comes like wind and fire, filling the room with awe, movement, and divine power.",
          "People from many nations hear the mighty works of God in their own languages, creating a busy and astonished crowd scene."
        ],
        panelSpeakers: ["Narrator", "Crowd"]
      },
      {
        titleSuffix: "Peter Preaches",
        panelDescriptions: [
          "Peter stands boldly with the apostles and explains that the risen Jesus has poured out the promised Spirit.",
          "Peter presses the crowd with the message of Jesus' death, resurrection, and lordship, calling for repentance."
        ],
        panelSpeakers: ["Peter", "Peter"]
      },
      {
        titleSuffix: "A New Community",
        panelDescriptions: [
          "Large numbers respond, repent, and are baptized, creating a scene of public commitment and joyful surrender.",
          "The new believers share meals, prayer, generosity, and worship together in a vibrant communal life."
        ],
        panelSpeakers: ["Narrator", "Narrator"]
      }
    ]
  },
  {
    englishTitle: "The Healing at the Temple and Bold Witness",
    hatamTitle: "The Healing at the Temple and Bold Witness",
    scriptureRange: "Acts 3:1-4:31",
    overview:
      "A lame man is healed, crowds gather in amazement, and Peter and John speak boldly despite arrest and threats.",
    goal:
      "Show how miraculous power and bold gospel witness go together in the early Jerusalem church.",
    layoutStrategy:
      "Pair public miracle scenes with speeches, interrogation, and a triumphant prayer response.",
    pages: [
      {
        titleSuffix: "The Beautiful Gate",
        panelDescriptions: [
          "At the temple gate, the lame man asks for help while Peter and John stop and fix their gaze on him.",
          "Peter takes the man by the hand, and the healed man rises, leaps, and praises God in a burst of motion and joy."
        ],
        panelSpeakers: ["Narrator", "Peter"]
      },
      {
        titleSuffix: "The Crowd and the Council",
        panelDescriptions: [
          "A crowd rushes together in amazement, and Peter explains that the healing comes through the name of Jesus, not human power.",
          "Temple authorities seize Peter and John, bringing them before rulers and elders in a tense confrontation."
        ],
        panelSpeakers: ["Peter", "Narrator"]
      },
      {
        titleSuffix: "Threats and Prayer",
        panelDescriptions: [
          "Peter and John answer with fearless conviction, declaring that they cannot stop speaking about what they have seen and heard.",
          "The believers pray for boldness together, and the place is shaken as they are freshly strengthened by God."
        ],
        panelSpeakers: ["Peter", "Narrator"]
      }
    ]
  },
  {
    englishTitle: "Power, Purity, and Persecution",
    hatamTitle: "Power, Purity, and Persecution",
    scriptureRange: "Acts 4:32-5:42",
    overview:
      "The church displays radical generosity, God judges hypocrisy, the apostles perform signs, and persecution intensifies.",
    goal:
      "Show that the Spirit-filled church is both powerful and holy, advancing despite fear and opposition.",
    layoutStrategy:
      "Move from internal purity to public miracles to imprisonment, release, and courageous persistence.",
    pages: [
      {
        titleSuffix: "Generosity and Judgment",
        panelDescriptions: [
          "Believers share their possessions freely and care for one another in a scene of visible unity and generosity.",
          "Ananias and Sapphira deceive the church and fall under God's judgment, creating a sobering scene of holy fear."
        ],
        panelSpeakers: ["Narrator", "Peter"]
      },
      {
        titleSuffix: "Signs and Release",
        panelDescriptions: [
          "Crowds gather as many are healed through the apostles' ministry, making the church's public witness impossible to ignore.",
          "The apostles are imprisoned, but an angel opens the prison and sends them back out to keep preaching."
        ],
        panelSpeakers: ["Narrator", "Angel"]
      },
      {
        titleSuffix: "Beaten but Rejoicing",
        panelDescriptions: [
          "The council rages, but Gamaliel counsels restraint while the apostles stand firm under pressure.",
          "After being beaten, the apostles leave rejoicing that they were counted worthy to suffer for Jesus' name and continue teaching openly."
        ],
        panelSpeakers: ["Gamaliel", "Narrator"]
      }
    ]
  },
  {
    englishTitle: "Stephen's Wisdom and Martyrdom",
    hatamTitle: "Stephen's Wisdom and Martyrdom",
    scriptureRange: "Acts 6:1-8:3",
    overview:
      "The church appoints the Seven, Stephen speaks with Spirit-filled wisdom, and his martyrdom triggers widespread persecution.",
    goal:
      "Show Stephen as a faithful witness whose death becomes a turning point in the spread of the gospel.",
    layoutStrategy:
      "Build steadily from wise service to courtroom testimony to heavenly vision and violent martyrdom.",
    pages: [
      {
        titleSuffix: "Stephen Accused",
        panelDescriptions: [
          "The Seven are appointed to serve wisely, and Stephen emerges as a Spirit-filled leader doing wonders among the people.",
          "Opponents stir up false charges against Stephen, and he stands before the council calm, luminous, and unafraid."
        ],
        panelSpeakers: ["Narrator", "Narrator"]
      },
      {
        titleSuffix: "Stephen's Testimony",
        panelDescriptions: [
          "Stephen boldly recounts Israel's history before the council, standing firm while his listeners grow increasingly hostile.",
          "Stephen declares that he sees the Son of Man standing at God's right hand, visually separating heavenly glory from earthly rage."
        ],
        panelSpeakers: ["Stephen", "Stephen"]
      },
      {
        titleSuffix: "The First Martyr",
        panelDescriptions: [
          "Stephen is dragged out of the city and stoned while Saul watches over the garments, establishing his role in the persecution.",
          "Stephen dies praying for forgiveness, while believers mourn him and the church is scattered under severe pressure."
        ],
        panelSpeakers: ["Narrator", "Stephen"]
      }
    ]
  },
  {
    englishTitle: "The Gospel Spreads to Samaria and the Ethiopian",
    hatamTitle: "The Gospel Spreads to Samaria and the Ethiopian",
    scriptureRange: "Acts 8:4-40",
    overview:
      "Philip preaches in Samaria, many respond with joy, and the gospel reaches an Ethiopian official on the desert road.",
    goal:
      "Show the gospel moving beyond Jerusalem with joy, power, and surprising new inclusion.",
    layoutStrategy:
      "Keep the movement fast and adventurous, with both citywide response and a memorable road encounter.",
    pages: [
      {
        titleSuffix: "Samaria Receives the Word",
        panelDescriptions: [
          "Philip preaches in Samaria, evil spirits flee, and many people are healed as the city erupts with joy and amazement.",
          "The apostles confirm the Samaritans' reception of the Holy Spirit, showing the gospel crossing old boundaries."
        ],
        panelSpeakers: ["Philip", "Narrator"]
      },
      {
        titleSuffix: "The Desert Road",
        panelDescriptions: [
          "Philip is sent to the desert road and runs beside the Ethiopian official's chariot, hearing him read Isaiah.",
          "Philip explains the good news about Jesus, and the Ethiopian is baptized in a joyful scene of immediate faith and welcome."
        ],
        panelSpeakers: ["Narrator", "Philip"]
      }
    ]
  },
  {
    englishTitle: "Saul Meets Jesus",
    hatamTitle: "Saul Meets Jesus",
    scriptureRange: "Acts 9:1-31",
    overview:
      "Saul the persecutor encounters the risen Jesus, receives sight, and begins proclaiming the faith he once opposed.",
    goal:
      "Make Saul's conversion a memorable story of divine interruption, grace, and transformed allegiance.",
    layoutStrategy:
      "Center the block on shock, blindness, healing, and the visible reversal of Saul's identity and mission.",
    pages: [
      {
        titleSuffix: "The Damascus Road",
        panelDescriptions: [
          "Saul travels toward Damascus with fierce determination to arrest believers, surrounded by authority and urgency.",
          "A blazing heavenly light stops Saul, and he falls to the ground as Jesus confronts him in a scene of overwhelming divine interruption."
        ],
        panelSpeakers: ["Narrator", "Jesus"]
      },
      {
        titleSuffix: "From Persecutor to Preacher",
        panelDescriptions: [
          "Ananias overcomes his fear, lays hands on Saul, and Saul receives sight, baptism, and a new beginning.",
          "Saul boldly proclaims Jesus in the synagogues while former enemies and new believers react with shock and uncertainty."
        ],
        panelSpeakers: ["Ananias", "Saul"]
      }
    ]
  },
  {
    englishTitle: "Peter, Cornelius, and the Gospel for the Gentiles",
    hatamTitle: "Peter, Cornelius, and the Gospel for the Gentiles",
    scriptureRange: "Acts 9:32-11:18",
    overview:
      "Peter's ministry widens, Cornelius receives divine direction, and God unmistakably welcomes Gentiles into the church.",
    goal:
      "Highlight one of Acts' central theological moments: the gospel is for the nations, not only for the Jews.",
    layoutStrategy:
      "Use visions, travel, and household scenes to build toward the surprising public confirmation of Gentile inclusion.",
    pages: [
      {
        titleSuffix: "Peter's Expanding Ministry",
        panelDescriptions: [
          "Peter heals Aeneas and raises Tabitha, showing Jesus' power at work beyond Jerusalem in scenes of compassion and astonishment.",
          "Cornelius prays and receives an angelic command to send for Peter, creating a scene of reverence and expectancy."
        ],
        panelSpeakers: ["Peter", "Angel"]
      },
      {
        titleSuffix: "Visions and Meeting",
        panelDescriptions: [
          "Peter sees the sheet vision and wrestles with its meaning while messengers from Cornelius arrive at the right moment.",
          "Peter enters Cornelius's house, finds a gathered Gentile household, and begins speaking across a once-forbidden boundary."
        ],
        panelSpeakers: ["Narrator", "Peter"]
      },
      {
        titleSuffix: "The Spirit Falls",
        panelDescriptions: [
          "The Holy Spirit falls on the Gentiles while Peter is still speaking, and Jewish believers are amazed at what God has done.",
          "Peter later defends these events in Jerusalem, and the church glorifies God for granting repentance and life to the Gentiles."
        ],
        panelSpeakers: ["Narrator", "Peter"]
      }
    ]
  },
  {
    englishTitle: "Antioch Rises and God Delivers Peter",
    hatamTitle: "Antioch Rises and God Delivers Peter",
    scriptureRange: "Acts 11:19-12:25",
    overview:
      "The church at Antioch grows into a mission center, persecution continues, and God rescues Peter from prison.",
    goal:
      "Show both the strategic rise of Antioch and God's sovereign power over hostile rulers.",
    layoutStrategy:
      "Balance community-building and teaching scenes with a tense rescue narrative and royal downfall.",
    pages: [
      {
        titleSuffix: "Antioch",
        panelDescriptions: [
          "Scattered believers preach in Antioch, and a diverse new church takes shape with visible joy and growth.",
          "Barnabas and Saul teach the church, and the believers are first called Christians in a scene of identity and formation."
        ],
        panelSpeakers: ["Narrator", "Narrator"]
      },
      {
        titleSuffix: "Peter Delivered",
        panelDescriptions: [
          "Herod arrests Peter after killing James, but the church prays earnestly while Peter sleeps chained between soldiers.",
          "An angel leads Peter out of prison, and later Herod falls under judgment, contrasting human power with God's rule."
        ],
        panelSpeakers: ["Narrator", "Angel"]
      }
    ]
  },
  {
    englishTitle: "The First Mission and the Jerusalem Council",
    hatamTitle: "The First Mission and the Jerusalem Council",
    scriptureRange: "Acts 13:1-15:35",
    overview:
      "Paul and Barnabas are sent out, endure intense opposition, and the church confirms that Gentiles are saved by grace through faith.",
    goal:
      "Present mission advance and doctrinal clarity together as the church takes the gospel decisively to the nations.",
    layoutStrategy:
      "Use travel, preaching, conflict, and council debate to keep momentum high and the theological center clear.",
    pages: [
      {
        titleSuffix: "Sent Out",
        panelDescriptions: [
          "The Antioch church prays, fasts, and lays hands on Barnabas and Saul, sending them out with solemn joy.",
          "They confront spiritual opposition and preach in new cities, showing the gospel advancing despite resistance."
        ],
        panelSpeakers: ["Narrator", "Paul"]
      },
      {
        titleSuffix: "Opposition and Perseverance",
        panelDescriptions: [
          "Crowds react strongly to Paul's preaching, with some receiving the message and others turning violent against the missionaries.",
          "At Lystra Paul is attacked and left for dead, yet the mission continues with stubborn courage and endurance."
        ],
        panelSpeakers: ["Paul", "Paul"]
      },
      {
        titleSuffix: "The Council",
        panelDescriptions: [
          "Church leaders gather in Jerusalem to decide whether Gentile believers must become Jews, creating a tense and historic debate.",
          "The apostles and elders affirm salvation by grace, and the church sends out a unifying message that protects gospel freedom."
        ],
        panelSpeakers: ["Narrator", "Peter"]
      }
    ]
  },
  {
    englishTitle: "Paul's Second Journey",
    hatamTitle: "Paul's Second Journey",
    scriptureRange: "Acts 15:36-18:22",
    overview:
      "Paul and his companions carry the gospel through Macedonia and Greece, facing opposition, conversions, imprisonment, and public witness.",
    goal:
      "Give this journey the breadth it deserves, showing how the gospel spreads through hardship, hospitality, and public confrontation.",
    layoutStrategy:
      "Keep the rhythm varied: travel, conversion, prison, public debate, and long-term church planting.",
    pages: [
      {
        titleSuffix: "Called to Macedonia",
        panelDescriptions: [
          "Paul sees the Macedonian call and crosses into a new region, marking a major outward step in the mission.",
          "Lydia receives the gospel, and her household becomes a place of welcome and partnership."
        ],
        panelSpeakers: ["Narrator", "Narrator"]
      },
      {
        titleSuffix: "Prison in Philippi",
        panelDescriptions: [
          "Paul casts the spirit out of the slave girl, and her owners ignite a backlash that leads to public beating and imprisonment.",
          "At midnight Paul and Silas sing in prison, an earthquake shakes the cells open, and the jailer is stopped from despair."
        ],
        panelSpeakers: ["Paul", "Paul"]
      },
      {
        titleSuffix: "Cities in Turmoil",
        panelDescriptions: [
          "The mission moves through Thessalonica and Berea as some respond eagerly and others stir up hostility and pursuit.",
          "In Athens, Paul addresses a city full of idols, publicly proclaiming the true God and the risen Jesus."
        ],
        panelSpeakers: ["Narrator", "Paul"]
      },
      {
        titleSuffix: "Corinth",
        panelDescriptions: [
          "Paul settles into sustained ministry in Corinth, working, teaching, and forming a church in a major urban setting.",
          "Despite opposition, the Lord strengthens Paul to keep speaking, and the gospel takes root through perseverance."
        ],
        panelSpeakers: ["Paul", "Jesus"]
      }
    ]
  },
  {
    englishTitle: "Ephesus, Miracles, and the Riot",
    hatamTitle: "Ephesus, Miracles, and the Riot",
    scriptureRange: "Acts 18:23-20:38",
    overview:
      "Paul's ministry deepens in Ephesus through teaching, miracles, repentance, conflict, and farewell.",
    goal:
      "Show both the power of the gospel and the social upheaval it creates when it confronts entrenched spiritual and economic systems.",
    layoutStrategy:
      "Use a high-energy urban visual language with crowds, miracles, repentance, and large-scale public disorder.",
    pages: [
      {
        titleSuffix: "Power in Ephesus",
        panelDescriptions: [
          "Paul teaches boldly in Ephesus, and the word spreads with unusual force through sustained public ministry.",
          "Extraordinary miracles take place, showing Christ's power over sickness and evil spirits in unforgettable scenes."
        ],
        panelSpeakers: ["Paul", "Narrator"]
      },
      {
        titleSuffix: "Repentance and Spiritual Conflict",
        panelDescriptions: [
          "The failed attempt of the sons of Sceva exposes false power and fills the city with fear and respect for Jesus' name.",
          "New believers burn their costly magic books in a public act of repentance and renunciation."
        ],
        panelSpeakers: ["Narrator", "Narrator"]
      },
      {
        titleSuffix: "The Riot",
        panelDescriptions: [
          "Tradesmen whose profits depend on idol worship stir up the city, and a massive riot erupts in defense of Artemis.",
          "The city is finally quieted, but the tension makes clear that the gospel threatens both idols and the systems built around them."
        ],
        panelSpeakers: ["Demetrius", "Narrator"]
      },
      {
        titleSuffix: "Farewell to the Elders",
        panelDescriptions: [
          "Paul gathers the Ephesian elders and reminds them of his tears, trials, and faithful teaching among them.",
          "He entrusts them to God and parts from them in an emotional farewell scene marked by affection, warning, and resolve."
        ],
        panelSpeakers: ["Paul", "Paul"]
      }
    ]
  },
  {
    englishTitle: "Arrested but Still Witnessing",
    hatamTitle: "Arrested but Still Witnessing",
    scriptureRange: "Acts 21:1-26:32",
    overview:
      "Paul is arrested in Jerusalem and continues to testify before hostile crowds, religious leaders, governors, and kings.",
    goal:
      "Show that even chains cannot stop gospel witness, especially before powerful rulers and public audiences.",
    layoutStrategy:
      "Treat these chapters as a sequence of courtroom and riot scenes driven by speeches, threats, and providential rescue.",
    pages: [
      {
        titleSuffix: "Jerusalem Uproar",
        panelDescriptions: [
          "Paul arrives in Jerusalem and is soon seized by an enraged crowd in the temple, creating a chaotic mob scene.",
          "Roman soldiers intervene, and Paul turns the moment into public testimony before the people."
        ],
        panelSpeakers: ["Narrator", "Paul"]
      },
      {
        titleSuffix: "Plots and Hearings",
        panelDescriptions: [
          "Paul stands before the Sanhedrin, wisely dividing his opponents while tensions explode around him.",
          "A deadly plot is uncovered, and Paul is escorted under guard to Caesarea in a dramatic night transfer."
        ],
        panelSpeakers: ["Paul", "Narrator"]
      },
      {
        titleSuffix: "Before Governors",
        panelDescriptions: [
          "Paul answers accusations before Felix with composure and theological clarity despite political manipulation.",
          "Festus inherits the case, and Paul appeals to Caesar, turning imprisonment into a path toward Rome."
        ],
        panelSpeakers: ["Paul", "Paul"]
      },
      {
        titleSuffix: "Before a King",
        panelDescriptions: [
          "Paul gives his testimony before Agrippa and other elites, retelling his conversion and mission with courage and precision.",
          "Even powerful listeners are unsettled, but Paul remains fixed on persuading people toward Christ."
        ],
        panelSpeakers: ["Paul", "Paul"]
      }
    ]
  },
  {
    englishTitle: "The Shipwreck and the Gospel in Rome",
    hatamTitle: "The Shipwreck and the Gospel in Rome",
    scriptureRange: "Acts 27:1-28:31",
    overview:
      "Paul survives a violent sea voyage, reaches Rome through danger and providence, and keeps proclaiming the kingdom of God.",
    goal:
      "End the comic with danger, survival, healing, and a triumphant sense that the gospel has reached the heart of the empire.",
    layoutStrategy:
      "Give the storm and shipwreck strong action energy, then let the Rome ending feel open, hopeful, and unconquered.",
    pages: [
      {
        titleSuffix: "Storm at Sea",
        panelDescriptions: [
          "Paul warns the crew about danger, but the voyage presses on into worsening weather and growing fear.",
          "The storm becomes violent, the ship is battered, and the exhausted crew struggles to survive as hope seems to vanish."
        ],
        panelSpeakers: ["Paul", "Narrator"]
      },
      {
        titleSuffix: "Shipwreck and Malta",
        panelDescriptions: [
          "Paul encourages everyone with God's promise, and the final wreck sends people into the sea and onto floating debris.",
          "On Malta, Paul survives the snake bite and ministers healing, turning fear into amazement and blessing."
        ],
        panelSpeakers: ["Paul", "Narrator"]
      },
      {
        titleSuffix: "Rome",
        panelDescriptions: [
          "Paul arrives in Rome under guard yet meets people freely, showing both confinement and opportunity side by side.",
          "The book closes with Paul teaching boldly about the kingdom of God and the Lord Jesus Christ, ending on confidence and forward momentum."
        ],
        panelSpeakers: ["Narrator", "Paul"]
      }
    ]
  }
];

export const getStoryPanelDescription = (
  blockNumber: number,
  pageIndex: number,
  panelIndex: number
) =>
  storyBlocks[blockNumber - 1]?.pages[pageIndex]?.panelDescriptions[panelIndex] ?? "";

export const getStoryPanelSpeaker = (
  blockNumber: number,
  pageIndex: number,
  panelIndex: number
) =>
  storyBlocks[blockNumber - 1]?.pages[pageIndex]?.panelSpeakers[panelIndex] ?? "";
