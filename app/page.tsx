"use client";

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MousePointer2, Square, DoorOpen, Maximize, EyeOff, Eraser, Stamp, RefreshCw, Trash2, Wand2, Loader2, Save, Upload, FilePlus, BookOpen, X } from 'lucide-react';

import { GoogleGenAI } from "@google/genai";

const SUITS = ['Spades', 'Clubs', 'Hearts', 'Diamonds'] as const;
type Suit = typeof SUITS[number];

interface Card {
  id: string;
  suit?: Suit;
  value: string;
  numericValue: number;
  color: 'Red' | 'Black';
  isJoker?: boolean;
}

enum CellType {
  Floor = 'floor',
  Door = 'door',
  OpenPassage = 'open',
  SecretPassage = 'secret'
}

type Tool = 'pan' | 'floor' | 'door' | 'open' | 'secret' | 'erase' | 'stamp';

const CELL_SIZE = 32;

const CARD_VALUES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

const SOURCE_FEATURES = [
  "Altar to a forgotten god", "Bubbling acid pool", "Crumbling statues", "Glowing crystal formations", 
  "Rusted torture devices", "Abandoned campsite", "Bottomless chasm", "Intricate clockwork mural", 
  "Fountain of black water", "Pile of rusted weapons", "Iron cages suspended from chains", 
  "Vein of glowing ore", "Shattered mirrors", "Fleshy pods attached to walls", 
  "Ancient library with rotting books", "Bioluminescent mushroom grove", "Massive brass gears", 
  "Carved stone sarcophagi", "Pool of liquid silver", "Web-choked corridor", 
  "Humming arcane generator", "Shattered stained glass window", "Overgrown botanical experiment", 
  "Pillars of carved bone", "Chasm bridged by rusted chains"
];

const SOURCE_TREASURES = [
  "Bag of holding (slightly torn)", "Glowing cyan gemstone", "Masterwork obsidian dagger", 
  "Scroll of identify", "Potion of minor healing", "Gold idol of a spider", 
  "Silver locket with a faded portrait", "Clockwork bird that sings", "Ring of darkvision", 
  "Wand of sparks (2 charges)", "Ornate brass compass", "Map of the lower levels", 
  "Vial of pure astral energy", "Enchanted iron key", "Gem-encrusted goblet", 
  "Tome of forbidden spells", "Mithril chain shirt", "Amulet of the abyss", 
  "Bag of rare spices", "Crate of preserved rations", "Arcane battery (half charged)", 
  "Rusted but functional revolver", "Goggles of minute seeing", "Cloak of elvenkind (stained)", 
  "Decanter of endless water"
];

const SOURCE_PERILS = [
  "Poison dart trap", "Hidden pit trap", "Swarm of mechanical scarabs", "Spectral guardian", 
  "Gelatinous cube", "Animated armor", "Toxic gas vent", "Collapsing ceiling", 
  "Mimic disguised as a chest", "Flame jet trap", "Necrotic energy field", "Pack of feral ghouls", 
  "Clockwork sentry", "Acid slime", "Illusionary floor", "Crushing wall trap", 
  "Siren's song echoing", "Cursed idol that drains health", "Shadow demon ambush", 
  "Swarm of mutated rats", "Rogue arcane turret", "Floor electrified by exposed wires", 
  "Sudden gravity inversion", "Choking ash cloud", "Sentient, carnivorous vines"
];

const SOURCE_UNIQUE_EVENTS = [
  "A localized earthquake shakes the dungeon.", "All light sources are magically extinguished for 1 minute.", 
  "A ghostly procession passes through the room.", "Gravity reverses for 1d4 rounds.", 
  "A booming voice demands a sacrifice.", "The walls begin to bleed.", 
  "A portal to the astral plane briefly opens.", "All metal in the room becomes searing hot.", 
  "A friendly goblin merchant offers to trade.", "A rival adventuring party bursts into the room.", 
  "The room floods with knee-deep water.", "A magical silence falls over the area.", 
  "Time slows down; everyone acts at half speed.", "A hidden door reveals itself.", 
  "A powerful demon is summoned and immediately attacks.", "The ceiling collapses, dealing massive damage.", 
  "A healing spring bubbles up from the floor.", "All characters swap bodies for 1 hour.", 
  "A mysterious stranger offers a cryptic warning.", "The dungeon layout shifts; the way back is blocked.", 
  "A swarm of bats obscures vision.", "A magical aura grants everyone temporary hit points.", 
  "A cursed item binds itself to a random character.", "A riddle appears on the wall; solving it grants a boon.", 
  "A trap triggers, separating the party.", "A sudden drop in temperature causes freezing damage.", 
  "A beautiful melody charms those who fail a save.", "A localized anti-magic field activates.", 
  "A cache of high-tier loot is discovered unguarded.", "The dungeon boss makes an early appearance."
];

interface TableOfContents {
  features: string[];
  treasures: string[];
  perils: string[];
  uniqueEvents: string[];
}

const DELVE_NAMES = [
  "The Moontears", "Hell's Gate", "The Brass Citadel", "The Sunken Ziggurat",
  "The Obsidian Vault", "The Clockwork Labyrinth", "The Blood Forge", "The Silent Sanctum",
  "The Astral Ruin", "The Weeping Catacombs", "The Iron Prison", "The Hollow Mountain"
];

const DELVE_SETTINGS = [
  "A subterranean prison built to hold an ancient evil, now breached.",
  "The crashed remains of an astral galleon, half-buried in a cursed swamp.",
  "A sprawling, abandoned dwarven foundry powered by geothermal vents.",
  "A floating island of crystal and marble, slowly decaying from a magical blight.",
  "A network of natural caverns expanded by cultists worshipping a forgotten entity.",
  "An ancient necropolis submerged beneath a toxic, glowing underground lake.",
  "A clockwork tower that has drilled its way deep into the planet's crust.",
  "A tear in reality where the astral plane bleeds into the material world.",
  "A demonic fortress suspended over a caldera of boiling blood and magma."
];

const DELVE_INFORMATION = [
  "Local villagers report strange, rhythmic thumping echoing from the depths at midnight.",
  "It is said that whoever drinks from the central font will gain eternal life, or instant death.",
  "The original architects sealed themselves inside to protect their greatest creation.",
  "A rival adventuring party entered a week ago and hasn't been seen since.",
  "The air is toxic in the lower levels; breathing apparatus or magic is required.",
  "The dungeon actively rearranges itself when no one is looking.",
  "It is guarded by a rogue AI or bound demon that speaks through the walls.",
  "The Moontears are said to be hidden here, gems that grant wishes but curse the bearer.",
  "Hell's Gate is opening wider every day; the heat is becoming unbearable."
];

const DELVE_ARCHITECTURE = [
  "Walls of jagged obsidian, floors of polished basalt, and ceilings lost in darkness.",
  "Rusted iron plating, exposed brass pipes venting steam, and grating over bottomless pits.",
  "Crumbling white marble, overgrown with bioluminescent cyan fungi.",
  "Hewn stone blocks, covered in thick, dripping moss and ancient, illegible runes.",
  "Fleshy, pulsating walls with bone-like structural supports and acidic pools.",
  "Smooth, seamless alien metal that hums with a low, vibrating frequency.",
  "Petrified wood and woven vines, calcified by centuries of dripping mineral water.",
  "Scorched brimstone, rivers of lava, and cages of blackened iron.",
  "Crystalline structures that refract light into blinding, hypnotic patterns."
];

function getRandomItem<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

interface DelveContext {
  name: string;
  setting: string;
  information: string;
  architecture: string;
}

function createDecks() {
  const mainDeck: Card[] = [];
  const auxDeck: Card[] = [];

  for (const suit of SUITS) {
    const color = (suit === 'Hearts' || suit === 'Diamonds') ? 'Red' : 'Black';
    
    for (let i = 1; i <= 10; i++) {
      const value = i === 1 ? 'A' : i.toString();
      mainDeck.push({ id: `main-${suit}-${value}`, suit, value, numericValue: i, color });
    }

    auxDeck.push({ id: `aux-${suit}-J`, suit, value: 'J', numericValue: 11, color });
    auxDeck.push({ id: `aux-${suit}-Q`, suit, value: 'Q', numericValue: 12, color });
    auxDeck.push({ id: `aux-${suit}-K`, suit, value: 'K', numericValue: 13, color });
  }

  auxDeck.push({ id: `aux-Joker-Black`, value: 'Joker', numericValue: 0, color: 'Black', isJoker: true });
  auxDeck.push({ id: `aux-Joker-Red`, value: 'Joker', numericValue: 0, color: 'Red', isJoker: true });

  return { mainDeck: shuffle(mainDeck), auxDeck: shuffle(auxDeck) };
}

function shuffle(array: any[]) {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

const getSuitIcon = (suit?: Suit) => {
  switch (suit) {
    case 'Spades': return '♠';
    case 'Clubs': return '♣';
    case 'Hearts': return '♥';
    case 'Diamonds': return '♦';
    default: return '';
  }
};

const getSuitColor = (color: 'Red' | 'Black') => {
  return color === 'Red' ? 'text-red-800' : 'text-zinc-900';
};

const PlayingCard = ({ card }: { card: Card }) => {
  if (card.isJoker) {
    return (
      <div className={`w-12 h-16 bg-[#e6dfcc] rounded shadow-[inset_0_0_15px_rgba(139,69,19,0.3),_0_4px_6px_rgba(0,0,0,0.5)] border border-amber-700/60 flex flex-col items-center justify-center p-1 ${getSuitColor(card.color)} relative overflow-hidden`}>
        <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/aged-paper.png')] mix-blend-multiply pointer-events-none"></div>
        <span className="text-[8px] font-cinzel font-bold uppercase tracking-widest z-10" style={{ writingMode: 'vertical-rl' }}>Joker</span>
      </div>
    );
  }

  return (
    <div className={`w-12 h-16 bg-[#e6dfcc] rounded shadow-[inset_0_0_15px_rgba(139,69,19,0.3),_0_4px_6px_rgba(0,0,0,0.5)] border border-amber-700/60 flex flex-col justify-between p-1 ${getSuitColor(card.color)} relative overflow-hidden`}>
      <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/aged-paper.png')] mix-blend-multiply pointer-events-none"></div>
      <div className="text-[10px] font-cinzel font-bold leading-none z-10">{card.value}</div>
      <div className="text-lg text-center leading-none z-10 drop-shadow-sm">{getSuitIcon(card.suit)}</div>
      <div className="text-[10px] font-cinzel font-bold leading-none text-right rotate-180 z-10">{card.value}</div>
    </div>
  );
};

const ToolButton = ({ icon, label, active, onClick, disabled = false, color = 'text-amber-500' }: any) => (
  <button
    onClick={onClick}
    disabled={disabled}
    title={label}
    className={`p-2.5 rounded-lg transition-all duration-200 border ${
      active 
        ? 'bg-cyan-950/80 border-cyan-500 text-cyan-400 shadow-[0_0_12px_rgba(0,229,255,0.4)]' 
        : `bg-zinc-900/80 border-amber-700/30 hover:border-cyan-500/50 hover:text-cyan-400 hover:shadow-[0_0_8px_rgba(0,229,255,0.2)] ${color}`
    } ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
  >
    {icon}
  </button>
);

export default function DungeonGenerator() {
  const [mainDeck, setMainDeck] = useState<Card[]>([]);
  const [mainDiscard, setMainDiscard] = useState<Card[]>([]);
  const [auxDeck, setAuxDeck] = useState<Card[]>([]);
  const [auxDiscard, setAuxDiscard] = useState<Card[]>([]);

  const [currentRoomCards, setCurrentRoomCards] = useState<Card[]>([]);
  const [currentExitCards, setCurrentExitCards] = useState<Card[]>([]);

  const [grid, setGrid] = useState<Record<string, CellType>>({});
  const [tool, setTool] = useState<Tool>('pan');
  
  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [isDrawing, setIsDrawing] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [lastPanPoint, setLastPanPoint] = useState({ x: 0, y: 0 });
  const [stampGhost, setStampGhost] = useState<{ col: number, row: number } | null>(null);

  const [bgImage, setBgImage] = useState<string | null>(null);
  const [isGeneratingBg, setIsGeneratingBg] = useState(false);

  const [confirmDialog, setConfirmDialog] = useState<{ isOpen: boolean, message: string, onConfirm: () => void } | null>(null);
  const [alertDialog, setAlertDialog] = useState<string | null>(null);

  const [delveContext, setDelveContext] = useState<DelveContext | null>(null);
  const [toc, setToc] = useState<TableOfContents | null>(null);
  const [isTocModalOpen, setIsTocModalOpen] = useState(false);

  const generateDelve = () => {
    setDelveContext({
      name: getRandomItem(DELVE_NAMES),
      setting: getRandomItem(DELVE_SETTINGS),
      information: getRandomItem(DELVE_INFORMATION),
      architecture: getRandomItem(DELVE_ARCHITECTURE)
    });
  };

  const generateTOC = () => {
    const shuffleArray = (arr: string[]) => [...arr].sort(() => 0.5 - Math.random());
    setToc({
      features: shuffleArray(SOURCE_FEATURES).slice(0, 13),
      treasures: shuffleArray(SOURCE_TREASURES).slice(0, 13),
      perils: shuffleArray(SOURCE_PERILS).slice(0, 13),
      uniqueEvents: shuffleArray(SOURCE_UNIQUE_EVENTS).slice(0, 20),
    });
    setIsTocModalOpen(true);
  };

  useEffect(() => {
    const { mainDeck: initialMain, auxDeck: initialAux } = createDecks();
    setMainDeck(initialMain);
    setAuxDeck(initialAux);
    
    if (typeof window !== 'undefined') {
      setTransform({
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
        scale: 1
      });
    }
  }, []);

  const drawRoom = () => {
    let currentMain = [...mainDeck];
    let currentMainDiscard = [...mainDiscard];
    
    const drawMain = () => {
      if (currentMain.length === 0) {
        currentMain = shuffle(currentMainDiscard);
        currentMainDiscard = [];
      }
      return currentMain.pop()!;
    };

    const c1 = drawMain();
    const c2 = drawMain();
    const c3 = drawMain();

    const roomCards = [c1, c2, c3];
    currentMainDiscard.push(c1, c2, c3);

    setMainDeck(currentMain);
    setMainDiscard(currentMainDiscard);
    setCurrentRoomCards(roomCards);

    const exitsValue = c3.numericValue;
    let numExits = 0;
    if (exitsValue >= 1 && exitsValue <= 4) numExits = 1;
    else if (exitsValue >= 5 && exitsValue <= 8) numExits = 2;
    else if (exitsValue >= 9 && exitsValue <= 10) numExits = 3;

    let currentAux = [...auxDeck];
    let currentAuxDiscard = [...auxDiscard];

    const drawAux = () => {
      if (currentAux.length === 0) {
        currentAux = shuffle(currentAuxDiscard);
        currentAuxDiscard = [];
      }
      return currentAux.pop()!;
    };

    const exitCards = [];
    for (let i = 0; i < numExits; i++) {
      const ec = drawAux();
      exitCards.push(ec);
      currentAuxDiscard.push(ec);
    }

    setAuxDeck(currentAux);
    setAuxDiscard(currentAuxDiscard);
    setCurrentExitCards(exitCards);
    
    setTool('stamp');
  };

  const generateBackground = async () => {
    setIsGeneratingBg(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY });
      
      const prompt = delveContext?.architecture 
        ? `A dark, gritty dungeonpunk background texture, top down view of a dungeon floor. The architecture features: ${delveContext.architecture}. High fantasy, atmospheric, no text, seamless.`
        : 'A dark, gritty dungeonpunk background texture, top down view of a dark stone floor, featuring brass gears, chains, and glowing arcane cyan runes. High fantasy, industrial magic, atmospheric, no text, seamless.';

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: prompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: "16:9",
          }
        }
      });

      let base64Image = '';
      let mimeType = 'image/png';

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData && part.inlineData.data) {
          base64Image = part.inlineData.data;
          if (part.inlineData.mimeType) {
            mimeType = part.inlineData.mimeType;
          }
          break;
        }
      }

      if (base64Image) {
        setBgImage(`data:${mimeType};base64,${base64Image}`);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingBg(false);
    }
  };

  const getGridCoords = (clientX: number, clientY: number) => {
    const g = gRef.current;
    const svg = svgRef.current;
    if (!g || !svg) return null;
    
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    
    const ctm = g.getScreenCTM();
    if (!ctm) return null;
    
    const invertedCTM = ctm.inverse();
    const svgPoint = point.matrixTransform(invertedCTM);
    
    return {
      col: Math.floor(svgPoint.x / CELL_SIZE),
      row: Math.floor(svgPoint.y / CELL_SIZE)
    };
  };

  const width = currentRoomCards[0]?.numericValue || 0;
  const length = currentRoomCards[1]?.numericValue || 0;

  const applyTool = (clientX: number, clientY: number) => {
    const coords = getGridCoords(clientX, clientY);
    if (!coords) return;
    
    const key = `${coords.col},${coords.row}`;
    
    setGrid(prev => {
      const newGrid = { ...prev };
      if (tool === 'erase') {
        delete newGrid[key];
      } else if (tool !== 'pan' && tool !== 'stamp') {
        newGrid[key] = tool as CellType;
      }
      return newGrid;
    });
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button === 1 || tool === 'pan') {
      setIsPanning(true);
      setLastPanPoint({ x: e.clientX, y: e.clientY });
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (e.button === 0) {
      if (tool === 'stamp') {
        const coords = getGridCoords(e.clientX, e.clientY);
        if (coords && width > 0 && length > 0) {
          setGrid(prev => {
            const newGrid = { ...prev };
            for (let x = 0; x < width; x++) {
              for (let y = 0; y < length; y++) {
                newGrid[`${coords.col + x},${coords.row + y}`] = CellType.Floor;
              }
            }
            return newGrid;
          });
          setTool('floor');
          setStampGhost(null);
        }
      } else {
        setIsDrawing(true);
        applyTool(e.clientX, e.clientY);
        e.currentTarget.setPointerCapture(e.pointerId);
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isPanning) {
      const dx = e.clientX - lastPanPoint.x;
      const dy = e.clientY - lastPanPoint.y;
      setTransform(t => ({ ...t, x: t.x + dx, y: t.y + dy }));
      setLastPanPoint({ x: e.clientX, y: e.clientY });
    } else if (isDrawing) {
      applyTool(e.clientX, e.clientY);
    }
    
    if (tool === 'stamp') {
      const coords = getGridCoords(e.clientX, e.clientY);
      setStampGhost(coords);
    } else if (stampGhost) {
      setStampGhost(null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDrawing(false);
    setIsPanning(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const scaleAdjust = e.deltaY > 0 ? 0.9 : 1.1;
    
    const svg = svgRef.current;
    if (!svg) return;
    
    const point = svg.createSVGPoint();
    point.x = e.clientX;
    point.y = e.clientY;
    
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    
    const invertedCTM = ctm.inverse();
    const svgPoint = point.matrixTransform(invertedCTM);
    
    setTransform(t => {
      const newScale = Math.max(0.1, Math.min(5, t.scale * scaleAdjust));
      const newX = svgPoint.x - (svgPoint.x - t.x) * (newScale / t.scale);
      const newY = svgPoint.y - (svgPoint.y - t.y) * (newScale / t.scale);
      return { x: newX, y: newY, scale: newScale };
    });
  };

  const wallCells = useMemo(() => {
    const walls = new Set<string>();
    const dx = [-1, 0, 1, -1, 1, -1, 0, 1];
    const dy = [-1, -1, -1, 0, 0, 1, 1, 1];
    
    for (const key of Object.keys(grid)) {
      const [colStr, rowStr] = key.split(',');
      const col = parseInt(colStr, 10);
      const row = parseInt(rowStr, 10);
      
      for (let i = 0; i < 8; i++) {
        const ncol = col + dx[i];
        const nrow = row + dy[i];
        const nkey = `${ncol},${nrow}`;
        if (!grid[nkey]) {
          walls.add(nkey);
        }
      }
    }
    return walls;
  }, [grid]);

  const redCount = currentRoomCards.filter(c => c.color === 'Red').length;
  const blackCount = currentRoomCards.filter(c => c.color === 'Black').length;
  const exitType = redCount > blackCount ? 'Doors' : 'Open Passages';

  const getDirection = (card: Card) => {
    if (card.isJoker) return 'Secret Passage';
    switch (card.suit) {
      case 'Spades': return 'North';
      case 'Diamonds': return 'East';
      case 'Hearts': return 'South';
      case 'Clubs': return 'West';
      default: return '';
    }
  };

  const handleNew = () => {
    setConfirmDialog({
      isOpen: true,
      message: 'Are you sure you want to start a new map? This will clear the current grid and reset the decks.',
      onConfirm: () => {
        setGrid({});
        const { mainDeck: initialMain, auxDeck: initialAux } = createDecks();
        setMainDeck(initialMain);
        setAuxDeck(initialAux);
        setMainDiscard([]);
        setAuxDiscard([]);
        setCurrentRoomCards([]);
        setCurrentExitCards([]);
        setTool('pan');
        setConfirmDialog(null);
      }
    });
  };

  const handleSave = () => {
    const data = JSON.stringify(grid);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dungeon-map.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLoad = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);
        if (typeof parsed === 'object' && parsed !== null) {
          setGrid(parsed);
          setTool('pan');
        } else {
          throw new Error('Invalid format');
        }
      } catch (err) {
        setAlertDialog('Failed to load map. Invalid JSON format.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex h-screen w-full bg-zinc-950 text-zinc-200 font-sans overflow-hidden">
      
      {/* Sidebar */}
      <div className="w-80 bg-zinc-950 border-r border-amber-700/50 flex flex-col z-10 shadow-[4px_0_24px_rgba(0,0,0,0.8)] relative">
        <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/black-scales.png')] pointer-events-none"></div>
        
        <div className="p-5 border-b border-amber-700/50 relative z-10">
          <h1 className="text-2xl font-bold text-amber-500 font-cinzel tracking-tight drop-shadow-[0_0_8px_rgba(245,158,11,0.4)]">Dark Dungeons Delvers</h1>
          <p className="text-xs text-amber-700/80 mt-1 uppercase tracking-widest font-bold">Dungeonpunk Generator</p>
        </div>
        
        <div className="p-5 flex-1 overflow-y-auto relative z-10">
          {delveContext ? (
            <div className="mb-6 bg-zinc-900/80 rounded-lg p-4 border border-purple-900/40 shadow-[inset_0_0_20px_rgba(147,51,234,0.1)] relative overflow-hidden">
              <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/aged-paper.png')] mix-blend-multiply pointer-events-none"></div>
              <div className="relative z-10">
                <div className="flex justify-between items-start mb-3">
                  <h2 className="text-lg font-bold text-purple-400 font-cinzel drop-shadow-[0_0_5px_rgba(168,85,247,0.5)]">{delveContext.name}</h2>
                  <button onClick={generateDelve} className="text-zinc-500 hover:text-purple-400 transition-colors" title="Regenerate Delve">
                    <RefreshCw size={14} />
                  </button>
                </div>
                <div className="space-y-3 text-sm">
                  <div>
                    <span className="text-[10px] font-bold text-purple-700/80 uppercase tracking-widest font-cinzel block mb-1">Setting</span>
                    <p className="text-zinc-300 leading-relaxed text-xs">{delveContext.setting}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-purple-700/80 uppercase tracking-widest font-cinzel block mb-1">Information</span>
                    <p className="text-zinc-300 leading-relaxed text-xs">{delveContext.information}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-purple-700/80 uppercase tracking-widest font-cinzel block mb-1">Architecture</span>
                    <p className="text-zinc-300 leading-relaxed text-xs">{delveContext.architecture}</p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <button 
              onClick={generateDelve}
              className="w-full mb-6 py-3 bg-zinc-900 border border-purple-900/50 hover:border-purple-500 hover:text-purple-400 text-purple-500 rounded font-cinzel font-bold shadow-[0_0_15px_rgba(0,0,0,0.8)] transition-all flex items-center justify-center gap-2 uppercase tracking-wider"
            >
              <Wand2 size={18} />
              Generate Delve Context
            </button>
          )}

          {toc ? (
            <button 
              onClick={() => setIsTocModalOpen(true)}
              className="w-full mb-6 py-3 bg-zinc-900 border border-emerald-900/50 hover:border-emerald-500 hover:text-emerald-400 text-emerald-500 rounded font-cinzel font-bold shadow-[0_0_15px_rgba(0,0,0,0.8)] transition-all flex items-center justify-center gap-2 uppercase tracking-wider"
            >
              <BookOpen size={18} />
              View Table of Contents
            </button>
          ) : (
            <button 
              onClick={generateTOC}
              className="w-full mb-6 py-3 bg-zinc-900 border border-emerald-900/50 hover:border-emerald-500 hover:text-emerald-400 text-emerald-500 rounded font-cinzel font-bold shadow-[0_0_15px_rgba(0,0,0,0.8)] transition-all flex items-center justify-center gap-2 uppercase tracking-wider"
            >
              <BookOpen size={18} />
              Generate Table of Contents
            </button>
          )}

          <button 
            onClick={drawRoom}
            className="w-full py-3 bg-zinc-900 border border-amber-600/50 hover:border-cyan-400 hover:text-cyan-400 text-amber-500 rounded font-cinzel font-bold shadow-[0_0_15px_rgba(0,0,0,0.8)] transition-all flex items-center justify-center gap-2 uppercase tracking-wider"
          >
            <RefreshCw size={18} />
            Draw Next Room
          </button>

          <button 
            onClick={generateBackground}
            disabled={isGeneratingBg}
            className="w-full mt-4 py-2 bg-zinc-900/50 border border-zinc-700 hover:border-amber-500/50 text-zinc-400 hover:text-amber-500 rounded text-xs font-semibold shadow-inner transition-all flex items-center justify-center gap-2"
          >
            {isGeneratingBg ? <Loader2 size={14} className="animate-spin" /> : <Wand2 size={14} />}
            {isGeneratingBg ? 'Conjuring...' : 'Generate Thematic Background'}
          </button>

        </div>
        
        <div className="p-4 border-t border-amber-700/50 text-xs text-amber-700/60 flex justify-between font-cinzel font-bold relative z-10">
          <span>Main Deck: {mainDeck.length}</span>
          <span>Aux Deck: {auxDeck.length}</span>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 relative flex flex-col bg-zinc-950">
        
        {/* Thematic Background Image */}
        {bgImage && (
          <div 
            className="absolute inset-0 z-0 opacity-40 transition-opacity duration-1000"
            style={{ 
              backgroundImage: `url(${bgImage})`, 
              backgroundSize: 'cover', 
              backgroundPosition: 'center' 
            }}
          />
        )}
        
        {/* Toolbar */}
        <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-zinc-950/90 backdrop-blur-sm border border-amber-700/50 rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.8)] p-2 flex gap-1.5 z-10">
          <ToolButton icon={<MousePointer2 size={20} />} label="Pan" active={tool === 'pan'} onClick={() => setTool('pan')} />
          <div className="w-px h-8 bg-amber-900/50 my-auto mx-1" />
          <ToolButton icon={<Stamp size={20} />} label="Stamp Room" active={tool === 'stamp'} onClick={() => setTool('stamp')} disabled={currentRoomCards.length === 0} />
          <ToolButton icon={<Square size={20} />} label="Draw Floor" active={tool === 'floor'} onClick={() => setTool('floor')} />
          <div className="w-px h-8 bg-amber-900/50 my-auto mx-1" />
          <ToolButton icon={<DoorOpen size={20} />} label="Door" active={tool === 'door'} onClick={() => setTool('door')} color="text-purple-400" />
          <ToolButton icon={<Maximize size={20} />} label="Open Passage" active={tool === 'open'} onClick={() => setTool('open')} color="text-blue-400" />
          <ToolButton icon={<EyeOff size={20} />} label="Secret Passage" active={tool === 'secret'} onClick={() => setTool('secret')} color="text-red-400" />
          <div className="w-px h-8 bg-amber-900/50 my-auto mx-1" />
          <ToolButton icon={<Eraser size={20} />} label="Erase" active={tool === 'erase'} onClick={() => setTool('erase')} />
          <div className="w-px h-8 bg-amber-900/50 my-auto mx-1" />
          <ToolButton icon={<FilePlus size={20} />} label="New Map" active={false} onClick={handleNew} color="text-emerald-500 hover:bg-emerald-950 hover:border-emerald-500" />
          <ToolButton icon={<Save size={20} />} label="Save Map" active={false} onClick={handleSave} color="text-blue-500 hover:bg-blue-950 hover:border-blue-500" />
          <ToolButton icon={<Upload size={20} />} label="Load Map" active={false} onClick={() => fileInputRef.current?.click()} color="text-indigo-500 hover:bg-indigo-950 hover:border-indigo-500" />
          <input type="file" accept=".json" className="hidden" ref={fileInputRef} onChange={handleLoad} />
        </div>

        {/* Canvas */}
        <div className="flex-1 overflow-hidden cursor-crosshair relative z-0">
          <svg
            ref={svgRef}
            style={{ width: '100%', height: '100%', touchAction: 'none' }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            onWheel={handleWheel}
          >
            <defs>
              <pattern id="grid" width={CELL_SIZE} height={CELL_SIZE} patternUnits="userSpaceOnUse">
                <path d={`M ${CELL_SIZE} 0 L 0 0 0 ${CELL_SIZE}`} fill="none" stroke="#3f3f46" strokeWidth="0.5" strokeOpacity="0.5" />
              </pattern>
              <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>
            
            <g ref={gRef} transform={`translate(${transform.x}, ${transform.y}) scale(${transform.scale})`}>
              <rect x={-50000} y={-50000} width={100000} height={100000} fill="url(#grid)" />
              
              {/* Walls */}
              {Array.from(wallCells).map(key => {
                const [col, row] = key.split(',').map(Number);
                return (
                  <rect
                    key={`wall-${key}`}
                    x={col * CELL_SIZE}
                    y={row * CELL_SIZE}
                    width={CELL_SIZE}
                    height={CELL_SIZE}
                    fill="#09090b"
                    stroke="#b45309"
                    strokeWidth="1.5"
                  />
                );
              })}
              
              {/* Floors and Exits */}
              {Object.entries(grid).map(([key, type]) => {
                const [col, row] = key.split(',').map(Number);
                let fill = '#18181b';
                let stroke = 'none';
                let strokeWidth = '0';
                
                if (type === CellType.Floor) {
                  fill = 'rgba(24, 24, 27, 0.85)';
                  stroke = '#00e5ff';
                  strokeWidth = '0.5';
                }
                else if (type === CellType.Door) fill = '#8b5cf6';
                else if (type === CellType.OpenPassage) fill = '#0ea5e9';
                else if (type === CellType.SecretPassage) fill = '#f43f5e';
                
                return (
                  <rect
                    key={`cell-${key}`}
                    x={col * CELL_SIZE}
                    y={row * CELL_SIZE}
                    width={CELL_SIZE}
                    height={CELL_SIZE}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={strokeWidth}
                    filter={type === CellType.Floor ? 'url(#glow)' : 'none'}
                  />
                );
              })}
              
              {/* Exit Icons */}
              {Object.entries(grid).map(([key, type]) => {
                const [col, row] = key.split(',').map(Number);
                if (type === CellType.Floor) return null;
                
                const cx = col * CELL_SIZE + CELL_SIZE / 2;
                const cy = row * CELL_SIZE + CELL_SIZE / 2;
                
                let text = '';
                if (type === CellType.Door) text = 'D';
                else if (type === CellType.OpenPassage) text = 'O';
                else if (type === CellType.SecretPassage) text = 'S';
                
                return (
                  <text
                    key={`text-${key}`}
                    x={cx}
                    y={cy}
                    fill="#ffffff"
                    fontSize={CELL_SIZE * 0.6}
                    fontWeight="bold"
                    fontFamily="var(--font-cinzel)"
                    textAnchor="middle"
                    dominantBaseline="central"
                    pointerEvents="none"
                    style={{ textShadow: '0 0 4px rgba(0,0,0,0.8)' }}
                  >
                    {text}
                  </text>
                );
              })}

              {/* Stamp Ghost */}
              {tool === 'stamp' && stampGhost && width > 0 && length > 0 && (
                <rect
                  x={stampGhost.col * CELL_SIZE}
                  y={stampGhost.row * CELL_SIZE}
                  width={width * CELL_SIZE}
                  height={length * CELL_SIZE}
                  fill="rgba(0, 229, 255, 0.15)"
                  stroke="#00e5ff"
                  strokeWidth="2"
                  filter="url(#glow)"
                  pointerEvents="none"
                />
              )}
            </g>
          </svg>
        </div>
      </div>

      {/* Right Sidebar */}
      {currentRoomCards.length > 0 && (
        <div className="w-80 bg-zinc-950 border-l border-amber-700/50 flex flex-col z-10 shadow-[-4px_0_24px_rgba(0,0,0,0.8)] relative overflow-y-auto">
          <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/black-scales.png')] pointer-events-none"></div>
          
          <div className="p-5 border-b border-amber-700/50 relative z-10">
            <h2 className="text-xl font-bold text-amber-500 font-cinzel tracking-tight drop-shadow-[0_0_8px_rgba(245,158,11,0.4)]">Current Room</h2>
          </div>

          <div className="p-5 flex-1 relative z-10 space-y-8">
            <div>
              <h2 className="text-xs font-bold text-amber-700/80 uppercase tracking-widest mb-4 font-cinzel">Room Dimensions</h2>
              <div className="flex gap-2 justify-center mb-4">
                {currentRoomCards.map((card, i) => (
                  <PlayingCard key={i} card={card} />
                ))}
              </div>
              <div className="bg-zinc-900/80 rounded p-4 border border-amber-900/40 shadow-inner">
                <div className="flex justify-between mb-2">
                  <span className="text-zinc-500 font-cinzel text-sm">Size:</span>
                  <span className="font-bold text-amber-500">{width} × {length} squares</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-zinc-500 font-cinzel text-sm">Exits:</span>
                  <span className="font-bold text-amber-500">{currentExitCards.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500 font-cinzel text-sm">Exit Type:</span>
                  <span className="font-bold text-amber-500">{exitType}</span>
                </div>
              </div>
              
              {currentRoomCards.length === 3 && (
                <div className="bg-zinc-900/80 rounded p-4 border border-amber-900/40 shadow-inner mt-4 space-y-3">
                  <h3 className="text-xs font-bold text-amber-700/80 uppercase tracking-widest font-cinzel mb-2">Room Contents</h3>
                  {toc ? (
                    <>
                      <div className="flex flex-col gap-1 text-sm">
                        <span className="text-cyan-500 font-bold font-cinzel text-xs">Feature (Card 1)</span>
                        <span className="text-zinc-300">{toc.features[currentRoomCards[0].numericValue - 1]}</span>
                      </div>
                      <div className="flex flex-col gap-1 text-sm">
                        <span className="text-yellow-500 font-bold font-cinzel text-xs">Treasure (Card 2)</span>
                        <span className="text-zinc-300">{toc.treasures[currentRoomCards[1].numericValue - 1]}</span>
                      </div>
                      <div className="flex flex-col gap-1 text-sm">
                        <span className="text-red-500 font-bold font-cinzel text-xs">Peril (Card 3)</span>
                        <span className="text-zinc-300">{toc.perils[currentRoomCards[2].numericValue - 1]}</span>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-2">
                      <p className="text-xs text-zinc-500 italic mb-3">Generate a Table of Contents to reveal room contents.</p>
                      <button 
                        onClick={generateTOC}
                        className="px-3 py-1.5 bg-emerald-900/30 hover:bg-emerald-800/50 text-emerald-500 border border-emerald-800/50 rounded text-xs font-cinzel font-bold transition-colors"
                      >
                        Generate Tables
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {currentExitCards.length > 0 && (
              <div>
                <h2 className="text-xs font-bold text-amber-700/80 uppercase tracking-widest mb-4 font-cinzel">Exit Directions</h2>
                <div className="flex gap-2 justify-center flex-wrap mb-4">
                  {currentExitCards.map((card, i) => (
                    <PlayingCard key={i} card={card} />
                  ))}
                </div>
                <div className="bg-zinc-900/80 rounded p-4 border border-amber-900/40 shadow-inner space-y-3">
                  {currentExitCards.map((card, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <span className="w-8 text-center text-2xl drop-shadow-sm">{getSuitIcon(card.suit)}</span>
                      <span className="font-bold text-amber-500 font-cinzel tracking-wide">{getDirection(card)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            <div className="bg-cyan-950/20 border border-cyan-900/50 rounded p-4 text-sm text-cyan-200/80 shadow-[inset_0_0_20px_rgba(0,229,255,0.05)]">
              <p><strong>Arcane Tip:</strong> The Stamp tool is active. Click on the grid to place this room, then use the exit tools to place the exits on the walls.</p>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      {confirmDialog && confirmDialog.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-amber-700/50 p-6 rounded-xl shadow-2xl max-w-md w-full mx-4">
            <h3 className="text-xl font-cinzel font-bold text-amber-500 mb-4">Confirm Action</h3>
            <p className="text-zinc-300 mb-6">{confirmDialog.message}</p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDialog.onConfirm}
                className="px-4 py-2 rounded bg-amber-600 hover:bg-amber-500 text-white font-bold transition-colors shadow-[0_0_10px_rgba(217,119,6,0.5)]"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Alert Dialog */}
      {alertDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-red-700/50 p-6 rounded-xl shadow-2xl max-w-md w-full mx-4">
            <h3 className="text-xl font-cinzel font-bold text-red-500 mb-4">Notice</h3>
            <p className="text-zinc-300 mb-6">{alertDialog}</p>
            <div className="flex justify-end">
              <button 
                onClick={() => setAlertDialog(null)}
                className="px-4 py-2 rounded bg-red-600 hover:bg-red-500 text-white font-bold transition-colors shadow-[0_0_10px_rgba(220,38,38,0.5)]"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table of Contents Modal */}
      {isTocModalOpen && toc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-zinc-950 border border-amber-700/50 rounded-xl shadow-[0_0_40px_rgba(0,0,0,1)] w-full max-w-6xl max-h-[90vh] flex flex-col relative overflow-hidden">
            <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/black-scales.png')] pointer-events-none"></div>
            
            <div className="p-5 border-b border-amber-700/50 flex justify-between items-center bg-zinc-900/80 relative z-10">
              <div>
                <h2 className="text-2xl font-cinzel font-bold text-amber-500 drop-shadow-[0_0_8px_rgba(245,158,11,0.4)]">Table of Contents</h2>
                <p className="text-xs text-amber-700/80 uppercase tracking-widest font-bold mt-1">Dungeon Generation Tables</p>
              </div>
              <div className="flex gap-4 items-center">
                <button onClick={generateTOC} className="text-zinc-400 hover:text-emerald-400 transition-colors flex items-center gap-2 text-sm font-cinzel font-bold uppercase tracking-wider">
                  <RefreshCw size={16} /> Reroll Tables
                </button>
                <div className="w-px h-6 bg-amber-900/50"></div>
                <button onClick={() => setIsTocModalOpen(false)} className="text-zinc-400 hover:text-white transition-colors bg-zinc-800 hover:bg-zinc-700 p-2 rounded-lg">
                  <X size={20} />
                </button>
              </div>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
              {/* Features Table */}
              <div className="bg-zinc-900/50 rounded-lg p-4 border border-cyan-900/30">
                <h3 className="text-lg font-cinzel font-bold text-cyan-400 mb-4 border-b border-cyan-900/50 pb-2 flex items-center gap-2">
                  <Square size={16} /> Standard Features
                </h3>
                <ul className="space-y-3 text-sm">
                  {toc.features.map((item, i) => (
                    <li key={i} className="flex gap-3 items-start">
                      <span className="font-bold text-cyan-700 font-cinzel w-5 shrink-0 text-right">{CARD_VALUES[i]}</span> 
                      <span className="text-zinc-300 leading-tight">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              
              {/* Treasures Table */}
              <div className="bg-zinc-900/50 rounded-lg p-4 border border-yellow-900/30">
                <h3 className="text-lg font-cinzel font-bold text-yellow-500 mb-4 border-b border-yellow-900/50 pb-2 flex items-center gap-2">
                  <span className="text-xl leading-none">♦</span> Treasures
                </h3>
                <ul className="space-y-3 text-sm">
                  {toc.treasures.map((item, i) => (
                    <li key={i} className="flex gap-3 items-start">
                      <span className="font-bold text-yellow-700 font-cinzel w-5 shrink-0 text-right">{CARD_VALUES[i]}</span> 
                      <span className="text-zinc-300 leading-tight">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              
              {/* Perils Table */}
              <div className="bg-zinc-900/50 rounded-lg p-4 border border-red-900/30">
                <h3 className="text-lg font-cinzel font-bold text-red-500 mb-4 border-b border-red-900/50 pb-2 flex items-center gap-2">
                  <span className="text-xl leading-none">♠</span> Perils
                </h3>
                <ul className="space-y-3 text-sm">
                  {toc.perils.map((item, i) => (
                    <li key={i} className="flex gap-3 items-start">
                      <span className="font-bold text-red-700 font-cinzel w-5 shrink-0 text-right">{CARD_VALUES[i]}</span> 
                      <span className="text-zinc-300 leading-tight">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              
              {/* Unique Events Table */}
              <div className="bg-zinc-900/50 rounded-lg p-4 border border-purple-900/30">
                <h3 className="text-lg font-cinzel font-bold text-purple-400 mb-4 border-b border-purple-900/50 pb-2 flex items-center gap-2">
                  <Wand2 size={16} /> Unique Events
                </h3>
                <ul className="space-y-3 text-sm">
                  {toc.uniqueEvents.map((item, i) => (
                    <li key={i} className="flex gap-3 items-start">
                      <span className="font-bold text-purple-700 font-cinzel w-5 shrink-0 text-right">{i + 1}</span> 
                      <span className="text-zinc-300 leading-tight">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
