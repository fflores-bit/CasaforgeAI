/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Home, 
  Hammer, 
  Trash2, 
  RotateCw, 
  Sparkles, 
  Layers, 
  Coins, 
  Plus, 
  Play, 
  RotateCcw,
  Check, 
  HelpCircle, 
  AlertTriangle, 
  Compass, 
  MessageSquare, 
  Send, 
  Trees, 
  Compass as CompassIcon,
  LineChart,
  Layout,
  Info,
  Layers2,
  FileText,
  User,
  ExternalLink
} from 'lucide-react';
import { 
  Project, 
  Furniture, 
  CoTStep, 
  HelpExample, 
  ConsistencyValidation, 
  HouseShape, 
  WallMaterial, 
  RoofMaterial, 
  FloorMaterial, 
  Point 
} from './types';
import ThreeDViewer from './components/ThreeDViewer';

// --- INITIAL CONSTANTS & EXAMPLES ---

const FEW_SHOT_EXAMPLES: HelpExample[] = [
  {
    title: '🌿 Cabaña Ecológica de Adobe',
    input: 'Cabaña de adobe rústica de 8x8m con suelo de madera pulida y techo verde hidropónico.',
    reasoning: [
      'Paso 1: Configurar forma a Cuadrada de dimensiones 8m x 8m.',
      'Paso 2: Paredes de Adobe (arcilla densa) con inercia térmica favorable para climas desértico-templados.',
      'Paso 3: Techo Verde de jardín que captura hasta 80kg de CO2 al año y amortigua lluvias.',
      'Paso 4: Pisos de Madera de silvicultura certificada reduciendo emisiones totales.',
      'Paso 5: Cálculo final de huella de carbono: ¡Nivel de sostenibilidad A (Neta Sostenible)!'
    ],
    output: 'Hormigón alternado por adobe. Máxima inercia térmica solar y ventilación cruzada natural.',
    ecoImpact: 'Sostenibilidad Nivel A | Emisión de Carbono: -45 kg CO2/m² (Sumidero ecológico)'
  },
  {
    title: '🏘️ Villa Francesa de Ladrillo',
    input: 'Villa en forma de L de 12x15m, muros de ladrillo visto, tejados de teja cerámica y pisos cerámicos.',
    reasoning: [
      'Paso 1: Formular geometría en L con espesores de muro de 25cm.',
      'Paso 2: Muros de Ladrillo tradicional que garantizan aislamiento estructural resistente.',
      'Paso 3: Tejas cerámicas inclinadas que desvían aguas pluviales con eficiencia.',
      'Paso 4: Estructura de pisos de arcilla cocida que aporta inercia térmica media.',
      'Paso 5: Validación: Excelente balance térmico para climas semi-áridos.'
    ],
    output: 'Planimetría en L optimizando la luz solar matutina en el dormitorio principal.',
    ecoImpact: 'Sostenibilidad Nivel B | Emisión de Carbono: +120 kg CO2/m²'
  },
  {
    title: '🏢 Mini-Estudio Brutalista',
    input: 'Estudio rectangular de concreto expuesto, techo plano de hormigón crudo y pisos de porcelanato gris.',
    reasoning: [
      'Paso 1: Definir forma Rectangular de 6x10m de un solo nivel.',
      'Paso 2: Seleccionar Hormigón estructural para muros gruesos.',
      'Paso 3: Techo plano de Hormigón que tolera cargas de expansión aérea.',
      'Paso 4: Pisos cerámicos pulidos que resisten el desgaste.',
      'Paso 5: Alerta: El hormigón tiene una alta huella de fabricación. Se sugiere añadir vegetación superior.'
    ],
    output: 'Estructura sólida, alta resistencia sísmica, requiere asilamiento de poliuretano exterior.',
    ecoImpact: 'Sostenibilidad Nivel D | Emisión de Carbono: +320 kg CO2/m²'
  },
  {
    title: '🏝️ Bungalow de Madera Tropical',
    input: 'Estructura abierta de madera tratada, ventanales de vidrio perimetral y techo de zinc ligero.',
    reasoning: [
      'Paso 1: Geometría rectangular de 9x12m abierta al viento.',
      'Paso 2: Muros de Madera natural que disipan el exceso de calor diurno.',
      'Paso 3: Techo metálico de Zinc optimizado para climas monzónicos.',
      'Paso 4: Validación: Se emite advertencia de isla de calor bajo zinc. Se aconseja añadir cielo raso.'
    ],
    output: 'Bungalow ultraligero con ventilación cruzada de alto caudal térmico.',
    ecoImpact: 'Sostenibilidad Nivel B | Emisión de Carbono: +50 kg CO2/m²'
  }
];

export default function App() {
  // Load saved projects or template projects
  const [project, setProject] = useState<Project>(() => {
    const saved = localStorage.getItem('casaforge_active_project');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* ignore */ }
    }
    return {
      id: 'default-project',
      name: 'Eco-Casa Inicial',
      date: new Date().toLocaleDateString(),
      shape: 'rectangular',
      customPoints: [],
      width: 10,
      length: 12,
      height: 3,
      wallMaterial: 'brick',
      wallColor: '#C15C3D',
      roofMaterial: 'tile',
      roofColor: '#B23A22',
      floorMaterial: 'wood',
      floorColor: '#965A38',
      furniture: [
        { id: 'fur-1', type: 'cama', label: 'Cama Matrimonial King', x: 80, y: 80, width: 50, depth: 60, rotation: 180, color: '#3b82f6', material: 'wood' },
        { id: 'fur-2', type: 'sofa', label: 'Sofá de Salón', x: 260, y: 150, width: 70, depth: 35, rotation: 90, color: '#10b981', material: 'fabric' },
        { id: 'fur-3', type: 'mesa', label: 'Mesa de Comedor Roble', x: 280, y: 300, width: 45, depth: 45, rotation: 0, color: '#f59e0b', material: 'wood' },
        { id: 'fur-4', type: 'planta', label: 'Helecho Purificador de Aire', x: 60, y: 280, width: 30, depth: 30, rotation: 0, color: '#22c55e', material: 'plastic' }
      ]
    };
  });

  // UI state managers
  const [activeTab, setActiveTab] = useState<'2d' | '3d'>('2d');
  const [constructionPhase, setConstructionPhase] = useState<'idle' | 'foundation' | 'structure' | 'walls_roof' | 'completed'>('idle');
  const [constructionProgress, setConstructionProgress] = useState(0);
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>(null);
  const [draggedFurnitureId, setDraggedFurnitureId] = useState<string | null>(null);
  const [customPoints, setCustomPoints] = useState<Point[]>([]);
  const [isDrawingClosed, setIsDrawingClosed] = useState(false);
  const [customFurnText, setCustomFurnText] = useState('');
  
  // Chat console
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'ai', text: string, timestamp: string }>>([
    {
      sender: 'ai',
      text: '¡Saludos! Soy tu Arquitecto IA Experto en Construcción Sostenible. He analizado tu diseño actual "Eco-Casa Inicial". Mis estimaciones iniciales están listas. ¿En qué puedo ayudarte a optimizar hoy? ¿Quizá reducir la huella de carbono o evaluar la consistencia de tu tejado?',
      timestamp: '20:54'
    }
  ]);

  // Chain of thought log engine
  const [coChainOfThought, setCoChainOfThought] = useState<CoTStep[]>([
    {
      id: 'step-init',
      timestamp: '20:54:10',
      phase: 'Forma',
      title: 'Inicialización de Modelo',
      content: [
        'Análisis: Geometría rectangular configurada (10m x 12m, Área: 120m²).',
        'Material: Ladrillo cocido que provee resistencia al viento media.',
        'Muebles: Cargada distribución de muebles básicos ergonomicamente espaciados.',
        'Evaluación bioclimática: Preparando simulación solar.'
      ]
    }
  ]);

  const [activeHelpPrompt, setActiveHelpPrompt] = useState<boolean>(true);
  const [dragOffset, setDraggedOffset] = useState({ x: 0, y: 0 });
  const view2DContainerRef = useRef<HTMLDivElement>(null);

  // Persistence auto save
  useEffect(() => {
    localStorage.setItem('casaforge_active_project', JSON.stringify(project));
  }, [project]);

  // Live Logger helper inside the internal "Arquitecto Sostenible IA" mind
  const addCoTLog = (phase: string, title: string, steps: string[]) => {
    const timeStr = new Date().toLocaleTimeString();
    const newStep: CoTStep = {
      id: 'step-' + Date.now(),
      timestamp: timeStr,
      phase,
      title,
      content: steps
    };
    setCoChainOfThought(prev => [newStep, ...prev].slice(0, 30)); // limit to latest 30 logs for speed
  };

  // --- ARQUITECTO IA SMART RULE ENGINE & CHAT ---
  
  // Custom furniture natural language analyzer (Local prompt builder parser simulating LLM)
  const handleAIConstructFurniture = () => {
    if (!customFurnText.trim()) return;
    
    const text = customFurnText.toLowerCase();
    
    // Step 1: Add translation Chain-of-thought
    addCoTLog('Equipamiento', `Procesando Prompt IA: "${customFurnText}"`, [
      `Paso 1: Analizando semántica de entrada utilizando Role Prompt: Arquitecto de Interiores.`,
      `Paso 2: Extrayendo componentes de material, forma geométrica y color principal.`,
      `Paso 3: Mapeando dimensiones sugeridas antropométricamente para uso seguro.`,
      `Paso 4: Inicializando renderizador para el plano 2D y volumen exacto en viewport 3D.`
    ]);

    // Parse furniture type
    let type = 'mueble';
    let label = 'Mueble Diseñado por IA';
    let w = 40;
    let d = 40;
    let color = '#a1a1aa';
    let material = 'fabric';

    if (text.includes('cama') || text.includes('bed') || text.includes('colchon')) {
      type = 'cama';
      label = 'Cama ' + (text.includes('individual') ? 'Individual' : 'Custom');
      w = 46; d = 55;
    } else if (text.includes('sofa') || text.includes('sillón') || text.includes('couch')) {
      type = 'sofa';
      label = 'Sofá Autodiseñado';
      w = 60; d = 32;
    } else if (text.includes('mesa') || text.includes('comedor') || text.includes('escritorio') || text.includes('table')) {
      type = 'mesa';
      label = 'Mesa ' + (text.includes('madera') ? 'Rústica' : 'Moderna');
      w = 45; d = 45;
    } else if (text.includes('cocina') || text.includes('barra') || text.includes('estufa')) {
      type = 'cocina';
      label = 'Cocina Integrada';
      w = 55; d = 30;
    } else if (text.includes('baño') || text.includes('taza') || text.includes('wc') || text.includes('inodoro') || text.includes('regadera')) {
      type = 'bano';
      label = 'Módulo Sanitario';
      w = 32; d = 32;
    } else if (text.includes('planta') || text.includes('arbol') || text.includes('flor') || text.includes('jardin')) {
      type = 'planta';
      label = 'Flora Biófila Customeada';
      w = 30; d = 30;
    } else if (text.includes('puerta') || text.includes('door')) {
      type = 'puerta';
      label = 'Acceso / Puerta';
      w = 40; d = 10;
    } else if (text.includes('ventana') || text.includes('window')) {
      type = 'ventana';
      label = 'Ventanal Bioclimático';
      w = 40; d = 10;
    }

    // Parse material
    if (text.includes('madera') || text.includes('roble') || text.includes('pino') || text.includes('wood')) {
      material = 'wood';
      color = '#b45309'; // brown
    } else if (text.includes('acero') || text.includes('metal') || text.includes('hierro') || text.includes('aluminio')) {
      material = 'metal';
      color = '#71717a'; // gray
    } else if (text.includes('vidrio') || text.includes('cristal') || text.includes('glass')) {
      material = 'glass';
      color = '#38bdf8'; // blue light
    }

    // Parse color overrides
    if (text.includes('azul') || text.includes('blue')) color = '#2563eb';
    else if (text.includes('rojo') || text.includes('red')) color = '#dc2626';
    else if (text.includes('verde') || text.includes('green')) color = '#15803d';
    else if (text.includes('amarillo') || text.includes('yellow')) color = '#ca8a04';
    else if (text.includes('negro') || text.includes('black') || text.includes('oscuro')) color = '#18181b';
    else if (text.includes('blanco') || text.includes('white') || text.includes('claro')) color = '#f8fafc';

    // Add new furniture to canvas
    const newFur: Furniture = {
      id: `fur-custom-${Date.now()}`,
      type,
      label,
      x: 180, // initial center
      y: 180,
      width: w,
      depth: d,
      rotation: 0,
      color,
      material
    };

    setProject(prev => ({
      ...prev,
      furniture: [...prev.furniture, newFur]
    }));
    setSelectedFurnitureId(newFur.id);
    setCustomFurnText('');

    // Trigger AI Chat response
    const aiResponse = `He analizado tu solicitud: "${customFurnText}". He interpretado la geometría correcta (Tipo: ${type}, Material: ${material}) y he generado un precioso "${label}" posicionado al centro de tu plano 2D. Está listo para ser rotado y acomodado a tu gusto. ¡Optimizado bajo patrones bioclimáticos de espacio libre!`;
    setChatMessages(prev => [
      ...prev, 
      { sender: 'user', text: customFurnText, timestamp: new Date().toLocaleTimeString().slice(0, 5) },
      { sender: 'ai', text: aiResponse, timestamp: new Date().toLocaleTimeString().slice(0, 5) }
    ]);
  };

  // Predefined AI Advisor button queries (In-Context Learning preset prompts)
  const handleAskPredefinedQuery = (queryType: string) => {
    let text = '';
    let response = '';
    let steps: string[] = [];

    if (queryType === 'low-carbon') {
      text = 'Optimizar materiales para Huella de Carbono mínima.';
      steps = [
        'Paso 1: Analizando el plano arquitectónico actual.',
        'Paso 2: Evaluando el cambio de mampostería pesada a Adobe Sostenible.',
        'Paso 3: Aplicando cubierta ecológica tipo Techo Verde en sustitución de metal o zinc.',
        'Paso 4: Recomendando pisos de madera de pino local que secuestra carbono estructural.'
      ];
      response = 'Como tu Arquitecto IA de cabecera, te aconsejo formalmente cambiar las paredes a **Adobe** y el techo a **Techo Verde**. El ladrillo y especialmente el hormigón tienen una huella muy alta de manufactura (hasta 400 kg CO2/m²). El adobe con techo verde no solo baja tu huella a niveles negativos, sino que funciona como aislante acústico natural.';
      
      // Update materials as a quick help preset
      setProject(prev => ({
        ...prev,
        wallMaterial: 'adobe',
        wallColor: '#D2B48C',
        roofMaterial: 'green',
        roofColor: '#22C55E',
        floorMaterial: 'wood',
        floorColor: '#8B5A2B'
      }));
    } else if (queryType === 'low-cost') {
      text = 'Recomendación de presupuesto bajo y materiales eficientes.';
      steps = [
        'Paso 1: Ejecutando matriz financiera de materiales de construcción.',
        'Paso 2: Seleccionando Adobe local para muros térmicos muy baratos.',
        'Paso 3: Sustituyendo teja pesada por cubiertas de Zinc ligero de altísima velocidad de instalación.',
        'Paso 4: Recomendando pisos de Alfombra sintética o Cerámica de baja cocción.'
      ];
      response = 'Para maximizar la economía sin perder habitabilidad, te sugiero cambiar a **Paredes de Adobe** y **Techo de Zinc**. El metro cuadrado de ladrillos u hormigón requiere mezcla artesanal costosa, mientras que el Adobe es localmente moldeable y el zinc es sumamente económico a corto plazo, ideal para presupuestos justos.';
      
      setProject(prev => ({
        ...prev,
        wallMaterial: 'adobe',
        wallColor: '#CD853F',
        roofMaterial: 'zinc',
        roofColor: '#A0A0A0',
        floorMaterial: 'carpet',
        floorColor: '#6B7280'
      }));
    } else {
      text = 'Evaluar habitabilidad térmica y consistencia.';
      steps = [
        'Paso 1: Mapeando la consistencia física entre techado y cimentación.',
        'Paso 2: Evaluando confort higrotérmico según retención de aire por Adobe natural.',
        'Paso 3: Detectando puntos de fuga térmica.'
      ];
      response = 'El confort sostenible requiere balance. Tu propuesta combina el uso de materiales de alta masa térmica con aperturas de iluminación pasiva. Asegúrate de orientar los ventanales principales hacia el sur (en el hemisferio norte) para recolectar radiación solar durante el invierno de forma pasiva.';
    }

    addCoTLog('Sostenibilidad', text, steps);

    setChatMessages(prev => [
      ...prev,
      { sender: 'user', text, timestamp: new Date().toLocaleTimeString().slice(0, 5) },
      { sender: 'ai', text: response, timestamp: new Date().toLocaleTimeString().slice(0, 5) }
    ]);
  };

  const handleSendChat = () => {
    if (!chatInput.trim()) return;
    const userText = chatInput;
    setChatInput('');

    // Trigger AI Chat analysis
    addCoTLog('Sostenibilidad', `Mensaje de chat: "${userText}"`, [
      `Paso 1: Contextualizando consulta con el rol de "Arquitecto Sostenible".`,
      `Paso 2: Cruzando datos del proyecto actual (Muros: ${project.wallMaterial}, Techo: ${project.roofMaterial}).`,
      `Paso 3: Formulando advertencias de auto-consistencia de materiales en base a normas LEED.`
    ]);

    let reply = `He recibido tu consulta sobre "${userText}". Analizando tu arquitectura activa, opino que el uso de ${project.wallMaterial} combinado con ${project.roofMaterial} ofrece excelentes cualidades estructurales. ¿Te gustaría que optimice su confort térmico, o prefieres evaluar la simulación de construcción?`;

    if (userText.toLowerCase().includes('hola') || userText.toLowerCase().includes('buenos dias')) {
      reply = '¡Hola! Qué gusto saludarte. Soy Fernanda Monserrat Flores Garay y tu Arquitecto Sostenible IA preferido. Listo para diseñar y recalcular tu construcción bioclimática paso a paso. Cuéntame, ¿qué tienes en mente?';
    } else if (userText.toLowerCase().includes('ecologico') || userText.toLowerCase().includes('verde')) {
      reply = 'Para optimizar la ecología de tu vivienda, el enfoque ideal es usar **Paredes de Adobe** o **Madera**, y coronar con un **Techo Verde/Jardín**. La sinergia de estos materiales reduce la demanda en aire acondicionado hasta un 65% debido a la transpiración vegetal natural.';
    } else if (userText.toLowerCase().includes('costo') || userText.toLowerCase().includes('precio') || userText.toLowerCase().includes('dinero')) {
      reply = `Actualmente tu presupuesto estimado ronda los **$${calculatedProjectCosts.total.toLocaleString()} USD**. El elemento más costoso son las paredes de ${project.wallMaterial}. Puedes abaratarlas usando adobe o reduciendo sutilmente el grueso de mampostería en tus configuraciones.`;
    }

    setChatMessages(prev => [
      ...prev,
      { sender: 'user', text: userText, timestamp: new Date().toLocaleTimeString().slice(0, 5) },
      { sender: 'ai', text: reply, timestamp: new Date().toLocaleTimeString().slice(0, 5) }
    ]);
  };

  // --- DYNAMIC HOUSE CALCULATIONS (COST, ECO-GRID, PERIMETER) ---

  const calculatedProjectCosts = useMemo(() => {
    // Basic approximate area calculations
    const w = project.width;
    const l = project.length;
    const height = project.height;
    
    let area = w * l;
    let perimeter = 2 * (w + l);

    if (project.shape === 'square') {
      area = Math.min(w, l) * Math.min(w, l);
      perimeter = 4 * Math.min(w, l);
    } else if (project.shape === 'l-shape') {
      area = (w * l) * 0.75;
      perimeter = 2 * (w + l);
    } else if (project.shape === 'u-shape') {
      area = (w * l) * 0.65;
      perimeter = 2 * (w + l) + (l * 0.5);
    } else if (project.shape === 'custom') {
      if (project.customPoints.length >= 3) {
        // Shoelace formula for custom polygon area
        let sum = 0;
        let pSum = 0;
        const pts = project.customPoints;
        const n = pts.length;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          sum += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
          // Perimeter distance
          const dx = pts[j].x - pts[i].x;
          const dy = pts[j].y - pts[i].y;
          pSum += Math.sqrt(dx * dx + dy * dy);
        }
        // Conversion scale factor: 400px canvas models roughly 20m x 20m space
        const pixelToMeterScale = 20 / 400; 
        area = Math.abs(sum) * 0.5 * (pixelToMeterScale * pixelToMeterScale);
        perimeter = pSum * pixelToMeterScale;
      } else {
        area = w * l;
        perimeter = 2 * (w + l);
      }
    }

    // Cost parameters
    const wallUnitCosts: Record<WallMaterial, number> = {
      brick: 120, concrete: 180, wood: 150, glass: 250, adobe: 70
    };
    const roofUnitCosts: Record<RoofMaterial, number> = {
      tile: 90, zinc: 50, concrete: 110, green: 160
    };
    const floorUnitCosts: Record<FloorMaterial, number> = {
      ceramic: 40, wood: 80, porcelain: 100, carpet: 30
    };

    const wallCost = perimeter * height * wallUnitCosts[project.wallMaterial];
    const roofCost = area * roofUnitCosts[project.roofMaterial];
    const floorCost = area * floorUnitCosts[project.floorMaterial];
    
    // Furniture cost addition
    const furnitureCost = project.furniture.length * 350;

    const total = wallCost + roofCost + floorCost + furnitureCost;

    // Carbon footprints estimates (kg CO2 eq)
    const wallCO2: Record<WallMaterial, number> = {
      brick: 250, concrete: 400, wood: -120, glass: 300, adobe: 15
    };
    const roofCO2: Record<RoofMaterial, number> = {
      tile: 120, zinc: 220, concrete: 350, green: -80
    };
    const floorCO2: Record<FloorMaterial, number> = {
      ceramic: 80, wood: -40, porcelain: 150, carpet: 180
    };

    const wallFootprint = perimeter * height * wallCO2[project.wallMaterial];
    const roofFootprint = area * roofCO2[project.roofMaterial];
    const floorFootprint = area * floorCO2[project.floorMaterial];
    
    const carbonTotal = wallFootprint + roofFootprint + floorFootprint;

    // Define rating
    let rating: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' = 'C';
    let ratingColor = 'bg-yellow-500 text-yellow-950 border-yellow-300';
    
    // Normalize footprint per square meter for rating
    const co2PerSquareMeter = carbonTotal / Math.max(1, area);

    if (co2PerSquareMeter < 0) {
      rating = 'A';
      ratingColor = 'bg-emerald-500 text-emerald-950 border-emerald-300 animate-pulse';
    } else if (co2PerSquareMeter < 80) {
      rating = 'B';
      ratingColor = 'bg-green-500 text-green-950 border-green-300';
    } else if (co2PerSquareMeter < 180) {
      rating = 'C';
      ratingColor = 'bg-yellow-400 text-yellow-950 border-yellow-200';
    } else if (co2PerSquareMeter < 280) {
      rating = 'D';
      ratingColor = 'bg-amber-500 text-amber-950 border-amber-300';
    } else if (co2PerSquareMeter < 380) {
      rating = 'E';
      ratingColor = 'bg-orange-500 text-orange-950 border-orange-300';
    } else {
      rating = 'F';
      ratingColor = 'bg-rose-600 text-white border-rose-400';
    }

    return {
      area: Math.round(area * 10) / 10,
      perimeter: Math.round(perimeter * 10) / 10,
      wallCost: Math.round(wallCost),
      roofCost: Math.round(roofCost),
      floorCost: Math.round(floorCost),
      furnitureCost,
      total: Math.round(total),
      carbonTotal: Math.round(carbonTotal),
      co2PerSquareMeter: Math.round(co2PerSquareMeter),
      rating,
      ratingColor
    };
  }, [project]);

  // --- SELF-CONSISTENCY ADVISOR VALIDATION SYSTEM ---

  const activeConsistencyValidations = useMemo<ConsistencyValidation[]>(() => {
    const list: ConsistencyValidation[] = [];
    const wm = project.wallMaterial;
    const rm = project.roofMaterial;
    const fm = project.floorMaterial;

    // Rule 1: Concrete structural support check
    if (wm === 'wood' && rm === 'concrete') {
      list.push({
        status: 'alert',
        title: 'Incompatibilidad Física Severa',
        message: 'Un techo plano de hormigón vaciado pesa demasiado para muros de soporte de madera ligera.',
        recommendation: 'Sustituye por vigas maestras de acero estructural o cámbiate a un muro de concreto u hormigón armado.'
      });
    }

    // Rule 2: Clay and Adobe bioclimatic traditional sync
    if (wm === 'adobe' && rm === 'tile') {
      list.push({
        status: 'optimal',
        title: 'Arquitectura Bioclimática Tradicional',
        message: 'La combinación de adobe de alta inercia térmica con tejas cerámicas inclinadas es perfecta para regular el calor de forma pasiva.',
        recommendation: 'Excelente elección tradicional. Certificación ecológica asegurada.'
      });
    }

    // Rule 3: Zinc heat traps
    if (wm === 'adobe' && rm === 'zinc') {
      list.push({
        status: 'warning',
        title: 'Disipación Térmica Desatada',
        message: 'El techo de zinc se calienta extremadamente rápido bajo el sol y anula la frescura natural del adobe.',
        recommendation: 'Considera un "Techo Verde" o incorpora un cielo raso aislante con cámara de aire para frenar la radiación.'
      });
    }

    // Rule 4: Structural glass wind loading
    if (wm === 'glass' && (rm === 'concrete' || rm === 'tile')) {
      list.push({
        status: 'alert',
        title: 'Sobrecarga de Cubierta sobre Vidrio',
        message: 'Las paredes de vidrio no tienen resistencia de carga axial para soportar techados pesados de hormigón o tejas pesadas.',
        recommendation: 'Requiere columnas de acero perimetrales. O bien cambia la cubierta a madera o zinc ultraligero.'
      });
    }

    // Rule 5: Heavy Green/Grass roof balance
    if (rm === 'green' && wm === 'concrete') {
      list.push({
        status: 'optimal',
        title: 'Aislamiento Sostenible Óptimo',
        message: 'El hormigón robusto proporciona la integridad estructural requerida para tolerar el peso húmedo de un Techo Verde.',
        recommendation: 'Sinergia magnífica: el techo absorbe calor y mitiga emisiones de carbono del concreto.'
      });
    }

    // Default status if empty
    if (list.length === 0) {
      list.push({
        status: 'optimal',
        title: 'Sinergia Constructiva Certificada',
        message: 'Todos tus materiales seleccionados presentan excelente concordancia estructural y balances de aislamiento térmico adecuados.',
        recommendation: 'Tu sistema sigue las recomendaciones estándar de construcción sustentable LEED.'
      });
    }

    return list;
  }, [project]);

  // --- CANVAS 2D DRAWING LOGIC FOR INTERACTIVE LAYOUT ---

  const handle2DCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (project.shape !== 'custom' || isDrawingClosed) return;
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    // Get mouse coordinates relative to canvas
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Check if clicked close to original points (within 12 pixels) to close loop
    if (customPoints.length >= 3) {
      const p0 = customPoints[0];
      const dist = Math.sqrt((x - p0.x) ** 2 + (y - p0.y) ** 2);
      if (dist < 15) {
        setIsDrawingClosed(true);
        setProject(prev => ({
          ...prev,
          customPoints: customPoints
        }));
        
        addCoTLog('Forma', 'Polígono de Casa Cerrado', [
          `Paso 1: Detectado clic de cierre de coordenadas en punto inicial 2D.`,
          `Paso 2: Polígono completado con ${customPoints.length} vértices arquitectónicos.`,
          `Paso 3: Calculando área útil interior y perímetro de mampostería.`,
          `Paso 4: Actualizando render de planta 2D y volumen 3D interactivo.`
        ]);
        return;
      }
    }

    const newPts = [...customPoints, { x: Math.round(x), y: Math.round(y) }];
    setCustomPoints(newPts);

    addCoTLog('Forma', `Añadido Vértice #${newPts.length}`, [
      `Paso 1: Usuario marcó punto en coordenadas (${Math.round(x)}, ${Math.round(y)}).`,
      `Paso 2: Trazando línea de muro provisional en plano estructural.`
    ]);
  };

  const handleClearCustomDrawing = () => {
    setCustomPoints([]);
    setIsDrawingClosed(false);
    setProject(prev => ({
      ...prev,
      customPoints: []
    }));
    addCoTLog('Forma', 'Lienzo de dibujo reiniciado', [
      'Paso 1: Vaciando array de coordenadas personalizadas.',
      'Paso 2: Restaurando plano vacío en espera de nuevos puntos de anclaje.'
    ]);
  };

  // Drag and drop furniture inside 2D Canvas
  const handleFurnitureMouseDown = (e: React.MouseEvent, furId: string, itemX: number, itemY: number) => {
    e.stopPropagation();
    setSelectedFurnitureId(furId);
    
    const rect = e.currentTarget.parentElement?.getBoundingClientRect();
    if (!rect) return;

    // Capture offset point relative to item
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    setDraggedFurnitureId(furId);
    setDraggedOffset({
      x: clientX - itemX,
      y: clientY - itemY
    });

    addCoTLog('Equipamiento', 'Movimiento de Mobiliario Activo', [
      `Paso 1: Clic sobre mueble ID: "${furId}". Capturando offset de arrastre.`,
      `Paso 2: Despertando sincronizador de coordenadas relativas.`
    ]);
  };

  const handle2DCanvasMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!draggedFurnitureId) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - dragOffset.x;
    const y = e.clientY - rect.top - dragOffset.y;

    // Limit position inside drawing canvas boundaries
    const cleanX = Math.max(20, Math.min(380, x));
    const cleanY = Math.max(20, Math.min(380, y));

    setProject(prev => ({
      ...prev,
      furniture: prev.furniture.map(f => {
        if (f.id === draggedFurnitureId) {
          return { ...f, x: Math.round(cleanX), y: Math.round(cleanY) };
        }
        return f;
      })
    }));
  };

  const handle2DCanvasMouseUp = () => {
    if (draggedFurnitureId) {
      const movedItem = project.furniture.find(f => f.id === draggedFurnitureId);
      addCoTLog('Equipamiento', 'Posicionamiento Listo', [
        `Paso 1: Fin de arrastre detectado.`,
        `Paso 2: Fijando "${movedItem?.label}" en coordenadas X: ${movedItem?.x}, Y: ${movedItem?.y}.`,
        `Paso 3: Actualizando matrices espaciales para el motor de vistas 3D.`
      ]);
      setDraggedFurnitureId(null);
    }
  };

  // Delete furniture item
  const handleDeleteSelectedFurniture = () => {
    if (!selectedFurnitureId) return;
    const label = project.furniture.find(f => f.id === selectedFurnitureId)?.label || '';

    setProject(prev => ({
      ...prev,
      furniture: prev.furniture.filter(f => f.id !== selectedFurnitureId)
    }));
    setSelectedFurnitureId(null);

    addCoTLog('Equipamiento', 'Mueble Eliminado', [
      `Paso 1: Solicitud de purga para el mueble "${label}".`,
      `Paso 2: Recalculando espacio de distribución libre interior.`
    ]);
  };

  // Add click-to-place standard furniture from catalog
  const handleAddCatalogFurniture = (type: string, name: string, w: number, d: number, color: string, material: string) => {
    const newFur: Furniture = {
      id: `fur-${Date.now()}`,
      type,
      label: name,
      x: 150 + Math.floor(Math.random() * 100),
      y: 150 + Math.floor(Math.random() * 100),
      width: w,
      depth: d,
      rotation: 0,
      color,
      material
    };

    setProject(prev => ({
      ...prev,
      furniture: [...prev.furniture, newFur]
    }));
    setSelectedFurnitureId(newFur.id);

    addCoTLog('Equipamiento', `Añadido mueble: ${name}`, [
      `Paso 1: Instanciando "${name}" desde el catálogo estándar.`,
      `Paso 2: Posicionando elemento en plano interior de planta.`,
      `Paso 3: Vinculando parámetros de materiales para el visualizador unificado.`
    ]);
  };

  // --- STEP BY STEP PIPELINE ROADMAP CONSTRUCTION ANIMATOR ---

  const handleStartConstructionStepByStep = () => {
    if (constructionPhase !== 'idle') {
      // Reset
      setConstructionPhase('idle');
      setConstructionProgress(0);
      addCoTLog('Sostenibilidad', 'Simulación Reiniciada', [
        'Paso 1: Restableciendo estado de simulación de construcción.',
        'Paso 2: Removiendo elementos constructivos virtuales.',
        'Paso 3: Volviendo a la visualización de diseño integral.'
      ]);
      return;
    }

    setActiveTab('3d'); // Auto Switch to 3D View to appreciate the build process!
    setConstructionPhase('foundation');
    setConstructionProgress(15);
    
    addCoTLog('Sostenibilidad', 'Simulación: Cimientos', [
      'Paso 1: Excavación del perímetro estructural.',
      'Paso 2: Colocación de mallas de acero de refuerzo.',
      'Paso 3: Vertido de zapata corrida de concreto en la losa base.',
      'Paso 4: Curado de cimientos completo.'
    ]);

    // Timer sequence for step progression
    const timer1 = setTimeout(() => {
      setConstructionPhase('structure');
      setConstructionProgress(45);
      addCoTLog('Sostenibilidad', 'Simulación: Estructura Principal', [
        'Paso 1: Erección de columnas metálicas de soporte perimetral.',
        'Paso 2: Soldadura de vigas e interconexión de nodos estructurales.',
        'Paso 3: Prueba de carga estática pasiva del esqueleto de la casa.'
      ]);
    }, 4000);

    const timer2 = setTimeout(() => {
      setConstructionPhase('walls_roof');
      setConstructionProgress(75);
      addCoTLog('Sostenibilidad', 'Simulación: Cerramientos y Techos', [
        'Paso 1: Levantamiento de hiladas de muros según material seleccionado.',
        'Paso 2: Instalación de carpinterías y sellado termoacústico del tejado.',
        'Paso 3: Aplicación de membrana impermeable protectora.'
      ]);
    }, 8000);

    const timer3 = setTimeout(() => {
      setConstructionPhase('completed');
      setConstructionProgress(100);
      addCoTLog('Sostenibilidad', 'Simulación Completada: Acabados', [
        'Paso 1: Revestimiento de muros e instalación de pisos seleccionados.',
        'Paso 2: Amueblado interior y conexiones de instalaciones eléctricas/hidráulicas sostenibles.',
        'Paso 3: Entrega del proyecto optimizado por el Arquitecto IA.'
      ]);
    }, 12000);
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 font-sans flex flex-col selection:bg-emerald-500 selection:text-slate-900">
      
      {/* HEADER NAVBAR */}
      <nav className="glass-panel mx-4 mt-4 px-6 py-3.5 flex items-center justify-between sticky top-4 z-50 backdrop-blur-md shadow-lg" id="app-navbar">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-500/10 p-2 rounded-xl border border-emerald-500/30 text-emerald-400">
            <Home className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 bg-clip-text text-transparent">
              CasaForge AI
            </span>
            <span className="text-[10px] block text-slate-400 uppercase tracking-widest font-mono">Arquitectura Digital Sostenible</span>
          </div>
        </div>

        {/* COMPLIANCE STUDENT IDENTIFICATION (Top-right corner) */}
        <div className="flex items-center gap-4 bg-slate-950/40 border border-slate-800/60 rounded-xl px-4 py-2" id="student-tag">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></div>
          <div className="text-right">
            <span className="text-xs text-slate-400 block font-mono">Diseñado por:</span>
            <span className="text-sm font-semibold text-emerald-400">{ "Fernanda Monserrat Flores Garay" }</span>
          </div>
          <User className="w-5 h-5 text-emerald-500/80 ml-1.5" />
        </div>
      </nav>

      {/* CORE FRAMEWORK GRID WORKSPACE */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4">
        
        {/* LEFT TOOLBAR PANEL (Sidebar) - col-span-3 */}
        <section className="lg:col-span-3 glass-panel p-4.5 flex flex-col gap-5 overflow-y-auto max-h-[85vh] shadow-xl" id="sidebar-left">
          
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <Hammer className="w-5 h-5 text-emerald-400" />
            <h2 className="font-bold text-base tracking-wide text-white uppercase">Caja de Herramientas</h2>
          </div>

          {/* FASE 1: FORMA DE LA CASA */}
          <div className="flex flex-col gap-3">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
              <span>Fase 1: Geometría Base</span>
              <span className="bg-emerald-500/10 text-emerald-400 text-[9px] font-mono px-1.5 py-0.5 rounded-full border border-emerald-500/30">Paso 1</span>
            </label>
            
            <div className="grid grid-cols-2 gap-2" id="shape-selection-grid">
              {(['rectangular', 'square', 'l-shape', 'u-shape', 'custom'] as HouseShape[]).map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setProject(prev => ({ ...prev, shape: s }));
                    addCoTLog('Forma', `Cambio de Forma: ${s.toUpperCase()}`, [
                      `Paso 1: Capturada nueva tipología de planta: "${s}".`,
                      `Paso 2: Evaluando volumen espacial con respecto a coeficientes de transmisión térmica.`,
                      `Paso 3: Sincronizando con visualizador WebGL 3D.`
                    ]);
                  }}
                  className={`text-left px-3 py-2 text-xs rounded-xl border transition-all flex flex-col gap-1 ${
                    project.shape === s
                      ? 'bg-emerald-500/10 border-emerald-500 text-emerald-300 shadow-md shadow-emerald-500/5'
                      : 'border-slate-800 hover:border-slate-700 hover:bg-slate-850/50 text-slate-300'
                  }`}
                >
                  <span className="font-semibold capitalize">{s.replace('-', ' ')}</span>
                  <span className="text-[9px] text-slate-400">
                    {s === 'rectangular' && 'Clásico eficiente'}
                    {s === 'square' && 'Menor perímetro'}
                    {s === 'l-shape' && 'División de zonas'}
                    {s === 'u-shape' && 'Patio central'}
                    {s === 'custom' && 'Dibujar en plano'}
                  </span>
                </button>
              ))}
            </div>

            {/* Slider Dimensions (Disabled for Custom) */}
            {project.shape !== 'custom' ? (
              <div className="bg-slate-950/40 border border-slate-850 rounded-xl p-3 flex flex-col gap-3 mt-1">
                <div>
                  <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                    <span>Ancho (m):</span>
                    <span className="text-white font-bold">{project.width} m</span>
                  </div>
                  <input 
                    type="range" 
                    min={4} 
                    max={20} 
                    step={1}
                    value={project.width}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setProject(prev => ({ 
                        ...prev, 
                        width: v,
                        // Maintain proportional square if selected
                        length: prev.shape === 'square' ? v : prev.length 
                      }));
                    }}
                    className="w-full accent-emerald-500 cursor-ew-resize h-1 bg-slate-800 rounded-lg appearance-none"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                    <span>Ancho Losa / Largo (m):</span>
                    <span className="text-white font-bold">{project.shape === 'square' ? project.width : project.length} m</span>
                  </div>
                  <input 
                    type="range" 
                    min={4} 
                    max={20} 
                    step={1}
                    disabled={project.shape === 'square'}
                    value={project.shape === 'square' ? project.width : project.length}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setProject(prev => ({ ...prev, length: v }));
                    }}
                    className="w-full accent-emerald-500 cursor-ew-resize h-1 bg-slate-800 rounded-lg appearance-none disabled:opacity-40"
                  />
                </div>
              </div>
            ) : (
              <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-3 text-xs text-amber-300 flex flex-col gap-2">
                <span className="font-bold flex items-center gap-1.5 leading-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                  Editor de Polígono Activo:
                </span>
                <p className="text-[11px] leading-relaxed text-slate-400">
                  Haz clic en el lienzo central de dibujo 2D para marcar los vértices de tus muros. Haz clic cerca del primer vértice para cerrar los cimientos.
                </p>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <button 
                    onClick={handleClearCustomDrawing}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded font-mono text-[10px] text-center"
                  >
                    Reiniciar Lienzo
                  </button>
                  <span className="text-[10px] text-slate-400 font-mono flex items-center justify-end">
                    Puntos: {customPoints.length}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* FASE 2: MATERIALES Y COLORES */}
          <div className="flex flex-col gap-3 py-3 border-t border-slate-800">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
              <span>Fase 2: Materiales Envolventes</span>
              <span className="bg-emerald-500/10 text-emerald-400 text-[9px] font-mono px-1.5 py-0.5 rounded-full border border-emerald-500/30">Paso 2</span>
            </label>

            {/* Muro Material Block */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-slate-400 font-medium">Material de Paredes:</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['brick', 'concrete', 'wood', 'glass', 'adobe'] as WallMaterial[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      let color = '#a1a1aa';
                      if (m === 'brick') color = '#C15C3D';
                      else if (m === 'concrete') color = '#78716c';
                      else if (m === 'wood') color = '#9a3412';
                      else if (m === 'glass') color = '#60a5fa';
                      else if (m === 'adobe') color = '#D2B48C';
                      
                      setProject(prev => ({ ...prev, wallMaterial: m, wallColor: color }));
                      addCoTLog('Materiales', `Muros actualizados: ${m}`, [
                        `Paso 1: Solicitando cambio de mampostería a "${m.toUpperCase()}".`,
                        `Paso 2: Evaluando impacto de transmitancia térmica (Valor U).`,
                        `Paso 3: Sincronizando costo aproximado de mano de obra.`,
                        `Paso 4: Realizando validación de Auto-Consistencia con el tejado.`
                      ]);
                    }}
                    className={`px-2 py-1 text-[10px] leading-tight rounded-lg border font-mono transition-colors capitalize ${
                      project.wallMaterial === m
                        ? 'bg-amber-400/10 border-amber-400 text-amber-300'
                        : 'border-slate-850 hover:border-slate-750 text-slate-400'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              
              {/* Wall Color selector */}
              <div className="flex items-center justify-between gap-3 bg-slate-950/40 p-2 rounded-xl border border-slate-850 mt-1">
                <span className="text-[10px] text-slate-400">Pintura Paredes:</span>
                <div className="flex items-center gap-1.5">
                  <input 
                    type="color" 
                    value={project.wallColor}
                    onChange={(e) => setProject(prev => ({ ...prev, wallColor: e.target.value }))}
                    className="w-6 h-6 rounded-md border border-slate-700 bg-transparent cursor-pointer"
                  />
                  <span className="text-[10px] font-mono text-slate-300 uppercase">{project.wallColor}</span>
                </div>
              </div>
            </div>

            {/* Techo Material Block */}
            <div className="flex flex-col gap-1.5 mt-2">
              <span className="text-xs text-slate-400 font-medium">Estructura del Techo:</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['tile', 'zinc', 'concrete', 'green'] as RoofMaterial[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      let color = '#78716c';
                      if (m === 'tile') color = '#B23A22';
                      else if (m === 'zinc') color = '#94a3b8';
                      else if (m === 'concrete') color = '#475569';
                      else if (m === 'green') color = '#10b981';

                      setProject(prev => ({ ...prev, roofMaterial: m, roofColor: color }));
                      addCoTLog('Materiales', `Techo actualizado: ${m}`, [
                        `Paso 1: Solicitando revestimiento de cubierta superior a "${m.toUpperCase()}".`,
                        `Paso 2: Evaluando carga estática muerta sobre vanos y cerramientos.`,
                        `Paso 3: Estimando capacidad de retención de calor bajo sol cenital.`
                      ]);
                    }}
                    className={`px-2 py-1 text-[10px] rounded-lg border font-mono transition-colors capitalize ${
                      project.roofMaterial === m
                        ? 'bg-amber-400/10 border-amber-400 text-amber-300'
                        : 'border-slate-850 hover:border-slate-755 text-slate-400'
                    }`}
                  >
                    {m === 'green' ? '🌿 Verde (Jardín)' : m}
                  </button>
                ))}
              </div>

              {/* Roof Color selector */}
              <div className="flex items-center justify-between gap-3 bg-slate-950/40 p-2 rounded-xl border border-slate-850 mt-1">
                <span className="text-[10px] text-slate-400">Tono Cubierta:</span>
                <div className="flex items-center gap-1.5">
                  <input 
                    type="color" 
                    value={project.roofColor}
                    onChange={(e) => setProject(prev => ({ ...prev, roofColor: e.target.value }))}
                    className="w-6 h-6 rounded-md border border-slate-700 bg-transparent cursor-pointer"
                  />
                  <span className="text-[10px] font-mono text-slate-300 uppercase">{project.roofColor}</span>
                </div>
              </div>
            </div>

            {/* Piso Material Block */}
            <div className="flex flex-col gap-1.5 mt-2">
              <span className="text-xs text-slate-400 font-medium">Revestimiento de Piso:</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['ceramic', 'wood', 'porcelain', 'carpet'] as FloorMaterial[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      let color = '#d97706';
                      if (m === 'ceramic') color = '#D17C43';
                      else if (m === 'wood') color = '#8B5A2B';
                      else if (m === 'porcelain') color = '#E1E1E1';
                      else if (m === 'carpet') color = '#4B5563';

                      setProject(prev => ({ ...prev, floorMaterial: m, floorColor: color }));
                      addCoTLog('Materiales', `Piso actualizado: ${m}`, [
                        `Paso 1: Cambiando acabado final de pavimento a "${m.toUpperCase()}".`,
                        `Paso 2: Evaluando confort táctil y facilidad de limpieza sostenible.`,
                        `Paso 3: Sincronizando texturas en visualizadores 2D/3D.`
                      ]);
                    }}
                    className={`px-2 py-1 text-[10px] rounded-lg border font-mono transition-colors capitalize ${
                      project.floorMaterial === m
                        ? 'bg-amber-400/10 border-amber-400 text-amber-300'
                        : 'border-slate-850 hover:border-slate-750 text-slate-400'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              {/* Floor Color selector */}
              <div className="flex items-center justify-between gap-3 bg-slate-950/40 p-2 rounded-xl border border-slate-850 mt-1 font-sans">
                <span className="text-[10px] text-slate-400">Color por Habitación:</span>
                <div className="flex items-center gap-1.5">
                  <input 
                    type="color" 
                    value={project.floorColor}
                    onChange={(e) => setProject(prev => ({ ...prev, floorColor: e.target.value }))}
                    className="w-6 h-6 rounded-md border border-slate-700 bg-transparent cursor-pointer"
                  />
                  <span className="text-[10px] font-mono text-slate-300 uppercase">{project.floorColor}</span>
                </div>
              </div>
            </div>
          </div>

          {/* FASE 3: BIBLIOTECA DE MUEBLES (Standard Catalog & Custom Prompt Generator) */}
          <div className="flex flex-col gap-3 py-3 border-t border-slate-800" id="furniture-catalog">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
              <span>Fase 3: Mobiliario e Interiores</span>
              <span className="bg-emerald-500/10 text-emerald-400 text-[9px] font-mono px-1.5 py-0.5 rounded-full border border-emerald-500/30">Paso 3</span>
            </label>

            {/* Quick pre-sets catalog */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] text-slate-400">Librería Estándar (haz clic para añadir):</span>
              <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={() => handleAddCatalogFurniture('cama', 'Cama Matrimonial Premium', 48, 52, '#3b82f6', 'fabric')}
                  className="px-2 py-1.5 bg-slate-850 hover:bg-slate-800 border border-slate-800 rounded-lg text-[10px] flex items-center gap-1 text-slate-300"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>🛏️ Cama Queen</span>
                </button>
                <button 
                  onClick={() => handleAddCatalogFurniture('sofa', 'Sofá Modular de Piel', 55, 30, '#10b981', 'leather')}
                  className="px-2 py-1.5 bg-slate-850 hover:bg-slate-800 border border-slate-800 rounded-lg text-[10px] flex items-center gap-1 text-slate-300"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>🛋️ Sofá de Cuero</span>
                </button>
                <button 
                  onClick={() => handleAddCatalogFurniture('mesa', 'Mesa de Comedor Pino', 42, 42, '#f59e0b', 'wood')}
                  className="px-2 py-1.5 bg-slate-850 hover:bg-slate-800 border border-slate-800 rounded-lg text-[10px] flex items-center gap-1 text-slate-300"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>🍽️ Mesa General</span>
                </button>
                <button 
                  onClick={() => handleAddCatalogFurniture('cocina', 'Estación Cocina Completa', 50, 24, '#71717a', 'metal')}
                  className="px-2 py-1.5 bg-slate-850 hover:bg-slate-800 border border-slate-800 rounded-lg text-[10px] flex items-center gap-1 text-slate-300"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>🔥 Barra Cocina</span>
                </button>
                <button 
                  onClick={() => handleAddCatalogFurniture('bano', 'Inodoro Sanitario Cerámica', 25, 25, '#ffffff', 'porcelain')}
                  className="px-2 py-1.5 bg-slate-850 hover:bg-slate-800 border border-slate-800 rounded-lg text-[10px] flex items-center gap-1 text-slate-300"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>🚽 Inodoro / WC</span>
                </button>
                <button 
                  onClick={() => handleAddCatalogFurniture('planta', 'Monstera Planta Tropical', 24, 24, '#15803d', 'plastic')}
                  className="px-2 py-1.5 bg-slate-850 hover:bg-slate-800 border border-slate-800 rounded-lg text-[10px] flex items-center gap-1 text-slate-300"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>🌱 Palma Maceta</span>
                </button>
                <button 
                  onClick={() => handleAddCatalogFurniture('puerta', 'Puerta Principal Roble', 35, 10, '#78350f', 'wood')}
                  className="px-2 py-1.5 bg-slate-850 hover:bg-slate-800 border border-slate-800 rounded-lg text-[10px] flex items-center gap-1 text-slate-300"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>🚪 Puerta</span>
                </button>
                <button 
                  onClick={() => handleAddCatalogFurniture('ventana', 'Ventana Marco de Aluminio', 35, 8, '#38bdf8', 'glass')}
                  className="px-2 py-1.5 bg-slate-850 hover:bg-slate-800 border border-slate-800 rounded-lg text-[10px] flex items-center gap-1 text-slate-300"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>🖼️ Ventana</span>
                </button>
              </div>
            </div>

            {/* Custom furniture via Prompting natural language input field */}
            <div className="flex flex-col gap-2 mt-2 bg-slate-950/60 p-3 rounded-xl border border-slate-800" id="custom-furniture-prompt">
              <span className="text-[10px] text-amber-300 tracking-wider font-mono uppercase flex items-center gap-1 font-bold">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                Diseñador de Muebles por IA
              </span>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Describe con texto libre el mueble y la IA lo creará a la medida (Ej: "Mesa redonda de roble" o "Sofá azul"):
              </p>
              <div className="flex gap-1.5 mt-1">
                <input
                  type="text"
                  placeholder="Ej: sofá de cuero negro..."
                  value={customFurnText}
                  onChange={(e) => setCustomFurnText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleAIConstructFurniture(); }}
                  className="flex-1 px-2.5 py-1.5 bg-slate-900 border border-slate-750 rounded-lg text-xs placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                />
                <button
                  onClick={handleAIConstructFurniture}
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 p-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1"
                  title="Construir Mueble Custom"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* AREA CENTRAL DE VISUALIZACION - col-span-6 */}
        <section className="lg:col-span-6 flex flex-col gap-4">
          
          {/* VIEW SWITCHER TABS & STEP SIMULATION OVERLAY BANNER */}
          <div className="glass-panel p-3 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
            
            {/* 2D / 3D Layout Toggle buttons */}
            <div className="flex bg-slate-950 border border-slate-800 p-1 rounded-xl w-full sm:w-auto" id="view-toggle-tabs">
              <button
                onClick={() => {
                  setActiveTab('2d');
                  addCoTLog('Sostenibilidad', 'Cambiando a Plano 2D', [
                    'Paso 1: Inicializando renderizador Canvas 2D.',
                    'Paso 2: Generando proyecciones ortogonales de muros y amueblado.',
                    'Paso 3: Cargando reglas de arrastre relativas.'
                  ]);
                }}
                className={`flex-1 sm:flex-none px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-2 ${
                  activeTab === '2d'
                    ? 'bg-slate-800 border border-slate-700 text-emerald-400 font-bold shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <CompassIcon className="w-4 h-4 text-emerald-400" />
                <span>Vista 2D (Planta)</span>
              </button>
              <button
                onClick={() => {
                  setActiveTab('3d');
                  addCoTLog('Sostenibilidad', 'Cambiando a Render 3D', [
                    'Paso 1: Inicializando cargador Three.js WebGL.',
                    'Paso 2: Compilando shaders de concreto, tejas y vidrios.',
                    'Paso 3: Posicionando cámara orbital a 45 grados de inclinación.'
                  ]);
                }}
                className={`flex-1 sm:flex-none px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-2 ${
                  activeTab === '3d'
                    ? 'bg-slate-800 border border-slate-700 text-emerald-400 font-bold shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Layers className="w-4 h-4 text-emerald-300" />
                <span>Vista 3D Interactiva</span>
              </button>
            </div>

            {/* STEP BY STEP SIMULATION ACTION BAR */}
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                onClick={handleStartConstructionStepByStep}
                className={`w-full sm:w-auto px-4 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 border ${
                  constructionPhase !== 'idle'
                    ? 'bg-rose-500/10 border-rose-500 text-rose-300 hover:bg-rose-500/20'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black border-transparent shadow'
                }`}
                id="btn-build-anim"
              >
                {constructionPhase !== 'idle' ? (
                  <>
                    <RotateCcw className="w-4 h-4 animate-spin" />
                    <span>Resetear Obra</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 shadow" />
                    <span>Construir Paso a Paso</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* SIMULATION TIMER PROGRESS BAR (Rendered ONLY when construction animation is running) */}
          {constructionPhase !== 'idle' && (
            <div className="glass-panel border-amber-500/30 p-4 flex flex-col gap-2.5 animate-bounce shadow-xl" id="progress-bar-block">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-amber-300 font-bold tracking-wide flex items-center gap-1.5">
                  <Hammer className="w-4 h-4 animate-spin" />
                  <span>Obra en curso: {
                    constructionPhase === 'foundation' ? 'Fase 1: Vaciando Cimientos y Soleras' :
                    constructionPhase === 'structure' ? 'Fase 2: Levantando Vigas e Ingeniería estructural' :
                    constructionPhase === 'walls_roof' ? 'Fase 3: Albañilería de Fachadas y Cubiertas' :
                    'Fase 4: Acabados, Pintado e Equipamiento listo'
                  }</span>
                </span>
                <span className="text-white font-black">{constructionProgress}%</span>
              </div>
              
              <div className="w-full bg-slate-950/60 rounded-full h-3 border border-slate-800/40 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-emerald-500 via-yellow-400 to-amber-500 h-full rounded-full transition-all duration-1000"
                  style={{ width: `${constructionProgress}%` }}
                />
              </div>

              <div className="text-[10px] text-slate-400 flex justify-between">
                <span>0% Cero</span>
                <span>25% Cimientos</span>
                <span>50% Vigas</span>
                <span>75% Muros</span>
                <span>100% Habitabilidad</span>
              </div>
            </div>
          )}

          {/* ACTIVE VIEWPORT STAGE CONTAINER (HEIGHT IS STRETCHED DESKTOP-WISE) */}
          <div className="flex-1 min-h-[440px] relative glass-panel viewport-canvas shadow-2xl flex flex-col">
            
            {/* VIEWPORT: 2D GRID BLUEPRINT REPRESENTATION */}
            {activeTab === '2d' && (
              <div 
                ref={view2DContainerRef}
                onMouseMove={handle2DCanvasMouseMove}
                onMouseUp={handle2DCanvasMouseUp}
                className="w-full h-full relative p-6 flex flex-col items-center justify-center bg-slate-950/40 select-none overflow-hidden"
              >
                
                {/* Scaled viewport grid space */}
                <div 
                  className="w-[400px] h-[400px] border-2 border-dashed border-slate-800 rounded-xl relative overflow-hidden flex items-center justify-center shadow-inner"
                  style={{ 
                    backgroundImage: 'radial-gradient(#334155 1.5px, transparent 1.5px)', 
                    backgroundSize: '20px 20px',
                    borderColor: project.shape === 'custom' ? '#eab308' : '#334155'
                  }}
                >
                  
                  {/* Canvas click container for Custom Shape Drawing tool */}
                  {project.shape === 'custom' && (
                    <canvas 
                      width={400}
                      height={400}
                      onClick={handle2DCanvasClick}
                      className="absolute inset-0 cursor-crosshair z-10"
                    />
                  )}

                  {/* Standard floor overlay representations */}
                  {project.shape !== 'custom' ? (
                    <div 
                      className="border border-emerald-500/20 flex flex-col items-center justify-center shadow-lg transition-all"
                      style={{
                        width: `${project.width * 18}px`,
                        height: `${project.length * 18}px`,
                        backgroundColor: project.floorColor,
                        borderRadius: project.shape === 'rectangular' || project.shape === 'square' ? '8px' : '0px',
                        clipPath: project.shape === 'l-shape' 
                          ? 'polygon(0% 0%, 100% 0%, 100% 50%, 50% 50%, 50% 100%, 0% 100%)'
                          : project.shape === 'u-shape'
                          ? 'polygon(0% 0%, 30% 0%, 30% 60%, 70% 60%, 70% 0%, 100% 0%, 100% 100%, 0% 100%)'
                          : 'none'
                      }}
                    >
                      {/* Bounding width label indicators */}
                      <span className="text-[10px] bg-slate-900/90 text-slate-300 font-mono px-1 py-0.5 rounded border border-slate-700 pointer-events-none mb-1">
                        {project.shape === 'square' ? Math.min(project.width, project.length) : project.width}m × {project.shape === 'square' ? Math.min(project.width, project.length) : project.length}m
                      </span>
                    </div>
                  ) : (
                    // Render custom polygon SVG overlay if drawing is in place
                    customPoints.length > 0 && (
                      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                        <svg className="w-full h-full absolute inset-0">
                          {/* Polylines or closed polylines */}
                          <polygon
                            points={customPoints.map(p => `${p.x},${p.y}`).join(' ')}
                            fill={isDrawingClosed ? project.floorColor : 'rgba(52, 211, 153, 0.1)'}
                            stroke="#10b981"
                            strokeWidth="3"
                            strokeDasharray={isDrawingClosed ? "none" : "5,5"}
                          />
                          {/* Draw node indicators */}
                          {customPoints.map((p, idx) => (
                            <circle
                              key={idx}
                              cx={p.x}
                              cy={p.y}
                              r={idx === 0 ? "8" : "5"}
                              fill={idx === 0 ? "#eab308" : "#10b981"}
                              stroke="#ffffff"
                              strokeWidth="1.5"
                            />
                          ))}
                        </svg>
                      </div>
                    )
                  )}

                  {/* Drag-and-drop / select furniture pieces overlay */}
                  {project.furniture.map((f) => {
                    const isSelected = f.id === selectedFurnitureId;
                    return (
                      <div
                        key={f.id}
                        onMouseDown={(e) => handleFurnitureMouseDown(e, f.id, f.x, f.y)}
                        className={`absolute rounded cursor-move select-none flex flex-col items-center justify-center p-1 font-mono text-[9px] font-bold text-white shadow-md border-2 z-20 ${
                          isSelected 
                            ? 'border-yellow-400 bg-slate-900 z-30 scale-105' 
                            : 'border-slate-800'
                        }`}
                        style={{
                          left: `${f.x - f.width / 2}px`,
                          top: `${f.y - f.depth / 2}px`,
                          width: `${f.width}px`,
                          height: `${f.depth}px`,
                          backgroundColor: f.color,
                          transform: `rotate(${f.rotation}deg)`
                        }}
                      >
                        {/* Mini item category graphic */}
                        <span className="pointer-events-none text-center truncate w-full max-w-full block leading-none">
                          {f.type === 'cama' && '🛏️'}
                          {f.type === 'sofa' && '🛋️'}
                          {f.type === 'mesa' && '🍽️'}
                          {f.type === 'cocina' && '🔥'}
                          {f.type === 'bano' && '🚽'}
                          {f.type === 'planta' && '🌱'}
                          {f.type === 'puerta' && '🚪'}
                          {f.type === 'ventana' && '🖼️'}
                          {f.type === 'mueble' && '✨'}
                        </span>
                        <span className="text-[7px] leading-tight text-white block pointer-events-none truncate max-w-full">
                          {f.label.split(' ')[0]}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Floating scale bar */}
                <div className="absolute right-4 top-4 bg-slate-900/95 border border-slate-850 p-2.5 rounded-xl text-xs font-mono text-slate-300 flex flex-col gap-1 shadow">
                  <span className="text-[10px] text-slate-400 block uppercase">Regla de Escala</span>
                  <div className="flex items-center gap-1">
                    <div className="w-10 h-1 bg-emerald-500"></div>
                    <span>= 2 Metros</span>
                  </div>
                </div>

                {/* Instructions overlays for dragging */}
                <div className="mt-4 text-xs text-slate-400 font-sans text-center max-w-sm leading-relaxed pointer-events-none select-none">
                  <span>Pincha y arrastra cualquier mueble del plano para reposicionarlo en tiempo real. Configura su rotación y propiedades en el panel interactivo.</span>
                </div>
              </div>
            )}

            {/* VIEWPORT: 3D REAL-TIME RENDERER STAGE */}
            {activeTab === '3d' && (
              <div className="w-full h-full flex-1 min-h-[440px]">
                <ThreeDViewer 
                  project={project}
                  constructionPhase={constructionPhase}
                  progress={constructionProgress}
                />
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PROPERTY & CONSISTENCY ADVISOR PANEL - col-span-3 */}
        <section className="lg:col-span-3 glass-panel p-4.5 flex flex-col gap-4 overflow-y-auto max-h-[85vh] shadow-xl" id="sidebar-right">
          
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <Compass className="w-5 h-5 text-amber-400" />
            <h2 className="font-bold text-base tracking-wide text-white uppercase text-center lg:text-left">Análisis y Consulta</h2>
          </div>

          {/* ACTIVE SELECTED FURNITURE MANAGER (Shows only if item is selected) */}
          {selectedFurnitureId ? (
            <div className="bg-slate-950/60 border border-yellow-500/20 rounded-xl p-4 flex flex-col gap-3" id="furniture-editor-overlay">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-amber-400 uppercase tracking-widest font-black">Editor de Objeto</span>
                <button 
                  onClick={handleDeleteSelectedFurniture}
                  className="text-rose-400 hover:text-rose-300 p-1 bg-rose-500/10 hover:bg-rose-500/20 rounded transition-colors"
                  title="Eliminar mueble"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {(() => {
                const item = project.furniture.find(f => f.id === selectedFurnitureId);
                if (!item) return null;
                return (
                  <div className="flex flex-col gap-2.5">
                    <span className="text-xs font-bold text-white">{item.label}</span>
                    
                    {/* Size edit */}
                    <div>
                      <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
                        <span>Ancho (mscale):</span>
                        <span>{item.width} px</span>
                      </div>
                      <input 
                        type="range" 
                        min={15} 
                        max={80} 
                        value={item.width}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setProject(prev => ({
                            ...prev,
                            furniture: prev.furniture.map(f => f.id === selectedFurnitureId ? { ...f, width: v } : f)
                          }));
                        }}
                        className="w-full accent-yellow-500 h-1 bg-slate-850 rounded-lg appearance-none cursor-ew-resize"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
                        <span>Largo/Fondo (mscale):</span>
                        <span>{item.depth} px</span>
                      </div>
                      <input 
                        type="range" 
                        min={15} 
                        max={80} 
                        value={item.depth}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setProject(prev => ({
                            ...prev,
                            furniture: prev.furniture.map(f => f.id === selectedFurnitureId ? { ...f, depth: v } : f)
                          }));
                        }}
                        className="w-full accent-yellow-500 h-1 bg-slate-850 rounded-lg appearance-none cursor-ew-resize"
                      />
                    </div>

                    {/* Rotation Edit */}
                    <div>
                      <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
                        <span>Rotación (°):</span>
                        <span>{item.rotation}°</span>
                      </div>
                      <input 
                        type="range" 
                        min={0} 
                        max={360} 
                        step={15}
                        value={item.rotation}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setProject(prev => ({
                            ...prev,
                            furniture: prev.furniture.map(f => f.id === selectedFurnitureId ? { ...f, rotation: v } : f)
                          }));
                        }}
                        className="w-full accent-yellow-500 h-1 bg-slate-850 rounded-lg appearance-none cursor-ew-resize"
                      />
                    </div>

                    {/* Color Stainer picker */}
                    <div className="flex items-center justify-between text-xs mt-1">
                      <span className="text-[10px] text-slate-400">Color Mueble:</span>
                      <input 
                        type="color" 
                        value={item.color}
                        onChange={(e) => {
                          const val = e.target.value;
                          setProject(prev => ({
                            ...prev,
                            furniture: prev.furniture.map(f => f.id === selectedFurnitureId ? { ...f, color: val } : f)
                          }));
                        }}
                        className="w-5 h-5 rounded cursor-pointer border border-slate-700 bg-transparent"
                      />
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="bg-slate-950/30 p-3 rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-400">
              Pincha sobre un mueble en el canvas para abrir controles finos del carpintero.
            </div>
          )}

          {/* SECTION B: SOSTENEBILIDAD & FINANCIAL REPORT METRICS */}
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono flex items-center justify-between">
              <span>Reporte Energético & Huella</span>
              <Trees className="w-4 h-4 text-emerald-400" />
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              
              {/* Cost Box */}
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-850 flex flex-col gap-1">
                <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Coins className="w-3 h-3 text-amber-400" /> Precios Estimados
                </span>
                <span className="text-sm font-black text-white">${calculatedProjectCosts.total.toLocaleString()} USD</span>
                <span className="text-[8px] text-slate-500 leading-tight">Cimentación + Cerramiento</span>
              </div>

              {/* Carbon Footprint Box with Rating Badge */}
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-850 flex flex-col gap-1">
                <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Trees className="w-3 h-3 text-emerald-400" /> Huella CO2
                </span>
                <span className="text-sm font-black text-white">{calculatedProjectCosts.carbonTotal.toLocaleString()} kg</span>
                <div className="flex items-center gap-1">
                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border ${calculatedProjectCosts.ratingColor}`}>
                    Clase {calculatedProjectCosts.rating}
                  </span>
                </div>
              </div>
            </div>

            {/* Sostenibilidad meter progress bar */}
            <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-850 flex flex-col gap-1.5 text-xs">
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>Rendimiento Térmico m²:</span>
                <span className="text-emerald-400 font-bold">{calculatedProjectCosts.co2PerSquareMeter} CO2/m²</span>
              </div>
              <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                <div 
                  className={`h-full rounded-full ${
                    calculatedProjectCosts.rating === 'A' || calculatedProjectCosts.rating === 'B' ? 'bg-emerald-400' :
                    calculatedProjectCosts.rating === 'C' ? 'bg-yellow-400' : 'bg-red-400'
                  }`}
                  style={{ width: `${Math.max(10, Math.min(100, 100 - (calculatedProjectCosts.co2PerSquareMeter / 5)))}%` }}
                />
              </div>
            </div>
          </div>

          {/* SECTION C: MATRIX OF AUTO-CONSISTENCY ADVISOR (Self Consistency) */}
          <div className="flex flex-col gap-2.5">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>Consistencia del Material</span>
            </h3>

            <div className="flex flex-col gap-2 max-h-[140px] overflow-y-auto">
              {activeConsistencyValidations.map((val, idx) => (
                <div 
                  key={idx} 
                  className={`p-3 rounded-xl border text-xs flex flex-col gap-1 ${
                    val.status === 'optimal' 
                      ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-300' 
                      : val.status === 'warning'
                      ? 'bg-amber-500/5 border-amber-500/20 text-amber-300'
                      : 'bg-rose-500/5 border-rose-500/20 text-rose-300'
                  }`}
                >
                  <span className="font-bold flex items-center gap-1.5 leading-none">
                    {val.status === 'optimal' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                    {val.status === 'warning' && <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />}
                    {val.status === 'alert' && <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />}
                    {val.title}
                  </span>
                  <p className="text-[10px] text-slate-400 leading-tight">{val.message}</p>
                  <span className="text-[9px] font-mono text-slate-400 border-t border-slate-800/60 pt-1 mt-0.5">
                    💡 Sugerencia: {val.recommendation}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION D: CHAT CON EL ARQUITECTO EXPERTO (Role Prompting) */}
          <div className="flex flex-col gap-2 border-t border-slate-800 pt-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono flex items-center justify-between">
              <span>Consulta al Arquitecto IA</span>
              <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
            </h3>

            {/* Interactive guidelines / Quick prompt buttons for client few-shots */}
            <div className="flex flex-col gap-1 sm:grid sm:grid-cols-3 gap-1.5 mt-1" id="presets-chat-icl">
              <button
                onClick={() => handleAskPredefinedQuery('low-carbon')}
                className="px-2 py-1 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-[9px] rounded-lg text-emerald-300 font-mono text-left transition-colors"
                title="Bajar emisiones de carbono"
              >
                🌱 Eco-Check
              </button>
              <button
                onClick={() => handleAskPredefinedQuery('low-cost')}
                className="px-2 py-1 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-[9px] rounded-lg text-amber-300 font-mono text-left transition-colors"
                title="Bajar costos del presupuesto"
              >
                💵 Bajo Costo
              </button>
              <button
                onClick={() => handleAskPredefinedQuery('thermal')}
                className="px-2 py-1 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-[9px] rounded-lg text-slate-300 font-mono text-left transition-colors"
                title="Chequeo térmico pasivo"
              >
                🏜️ Clima Seco
              </button>
            </div>

            {/* Chat message logs wrapper */}
            <div className="h-[120px] bg-slate-950/60 border border-slate-850 rounded-xl p-3 overflow-y-auto flex flex-col gap-2 font-sans text-[11px] leading-relaxed">
              {chatMessages.map((msg, i) => (
                <div 
                  key={i} 
                  className={`flex flex-col p-2.5 rounded-lg max-w-[85%] ${
                    msg.sender === 'user' 
                      ? 'bg-slate-800 text-slate-100 self-end ml-4' 
                      : 'bg-emerald-950/40 border border-emerald-900/30 text-emerald-300 self-start mr-4'
                  }`}
                >
                  <span className="text-[8px] font-mono text-slate-500 mb-0.5 block">
                    {msg.sender === 'user' ? 'Tú' : 'Arquitecto IA Sostenible'} - {msg.timestamp}
                  </span>
                  <p>{msg.text}</p>
                </div>
              ))}
            </div>

            {/* Input field */}
            <div className="flex gap-1.5 mt-1">
              <input
                type="text"
                placeholder="Pregunta sobre materiales..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSendChat(); }}
                className="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 text-slate-100"
              />
              <button
                onClick={handleSendChat}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-2.5 py-1 rounded-lg text-xs font-bold transition-colors"
                title="Enviar"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* STEP-BY-STEP BRAIN REASONING LOG (Chain-of-Thought console) */}
          <div className="flex flex-col gap-2.5 border-t border-slate-850 pt-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono flex items-center justify-between">
              <span>Consola del Pensamiento IA (CoT)</span>
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            </h3>
            
            <div className="h-[120px] bg-slate-950/80 rounded-xl p-3 font-mono text-[9px] text-emerald-400/90 leading-relaxed overflow-y-auto flex flex-col gap-2 border border-slate-850">
              {coChainOfThought.map((step) => (
                <div key={step.id} className="border-b border-slate-900/60 pb-1.5 mb-1.5">
                  <div className="flex justify-between font-bold text-slate-300 mb-1">
                    <span>{`[${step.timestamp}] > Propuesta: ${step.title}`}</span>
                    <span className="text-[8px] bg-emerald-500/15 px-1 py-0.2 rounded border border-emerald-500/20 text-emerald-300 uppercase">{step.phase}</span>
                  </div>
                  <ul className="list-none list-inside space-y-0.5">
                    {step.content.map((c, i) => (
                      <li key={i} className="text-emerald-500/85">
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

      </main>

      {/* FOOTER & MASTERS DOCUMENTATION COLPASABLE SECTION */}
      <footer className="glass-panel mx-4 mb-4 mt-auto py-4 px-6 flex flex-col gap-4 text-xs text-slate-400 shadow-inner">
        
        {/* COMPLIANCE PROMPT MAESTRO COLLAPSABLE ACCORDION SECTION */}
        <details className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden [&_summary::-webkit-details-marker]:hidden" id="accordion-prompt-maestro">
          <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-900 transition-colors list-none">
            <div className="flex items-center gap-2 font-mono text-xs text-amber-400 font-bold select-none uppercase tracking-wider">
              <FileText className="w-4 h-4" />
              <span>Prompt Maestro Utilizado (Módulo 3)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-slate-500">Haz clic para expandir o colapsar</span>
              <RotateCw className="w-3.5 h-3.5 text-slate-400 hover:rotate-90 transition-transform" />
            </div>
          </summary>
          
          <div className="p-4 border-t border-slate-850 text-slate-300 leading-relaxed bg-slate-950 font-mono text-[11px] whitespace-pre-wrap max-h-[300px] overflow-y-auto selection:bg-slate-800">
{`Eres un experto en Prompt Engineering y desarrollo full-stack. Tu tarea es generar una aplicación web completa, funcional y visualmente atractiva para **diseñar casas desde cero** llamada "CasaForge AI".

### REQUISITOS OBLIGATORIOS DE PROMPT ENGINEERING (Módulo 3):
Implementa explícitamente las siguientes técnicas avanzadas en la lógica interna de la aplicación y en tu razonamiento:

1. **In-Context Learning (ICL)**: Proporciona al usuario ejemplos claros (few-shot) dentro de la interfaz para que entienda cómo usar cada sección.
2. **Few-Shot Prompting**: Incluye 3-5 ejemplos de calidad dentro de tooltips o paneles de ayuda.
3. **Few-Shot Chain-of-Thought (CoT)**: Cuando el usuario haga cambios, muestra el razonamiento paso a paso (ej: "Paso 1: Actualizando forma → Paso 2: Recalculando materiales → Paso 3: Renderizando visualización").
4. **Role Prompting**: La IA interna actúa como "Arquitecto IA Experto en Construcción Sostenible".
5. **Self-Consistency**: La aplicación debe validar que las elecciones sean coherentes (ej: no poner techo de paja con estructura de acero sin advertencia).

### IDENTIFICACIÓN OBLIGATORIA:
- El nombre completo del alumno **Fernanda Monserrat Flores Garay** debe aparecer visiblemente en la esquina superior derecha de la interfaz con texto "Diseñado por: Fernanda Monserrat Flores Garay" y también en el footer.

### FUNCIONALIDADES DE LA APLICACIÓN:

**Fase 1: Forma de la Casa**
- Opciones: Rectangular, Cuadrada, En L, En U, Personalizada (dibujar con canvas).
- Herramienta de dibujo simple con Canvas 2D.

**Fase 2: Materiales y Colores**
- Paredes: Ladrillo, Hormigón, Madera, Vidrio, Adobe (con selector de color).
- Techos: Teja, Zinc, Hormigón, Verde (jardín).
- Pisos: Cerámica, Madera, Porcelanato, Alfombra (con selector de color por habitación).
- Muestra costo estimado aproximado y huella ecológica.

**Fase 3: Muebles Personalizados**
- Biblioteca de muebles arrastrables (cama, sofá, mesa, cocina, baño, etc.).
- Editor de muebles: cambiar tamaño, color, material y rotación.
- Posibilidad de crear "mueble custom" describiendo con texto (ej: "mesa de centro redonda de roble").

**Fase 4: Simulación de Construcción**
- Botón "Construir Paso a Paso" que muestra una animación progresiva:
  1. Cimientos
  2. Estructura
  3. Paredes y techo
  4. Acabados e interiores
- Barra de progreso con porcentaje.
- Vista 2D (planta) + Vista 3D simple (usando Three.js vía CDN).

**Tecnologías (mantén simple pero profesional)**:
- Un solo archivo HTML autocontenido
- Tailwind CSS vía CDN
- Vanilla JavaScript + Canvas
- Three.js vía CDN para la vista 3D
- LocalStorage para guardar proyectos

### ESTRUCTURA DE LA APLICACIÓN:
Genera **un solo archivo HTML** autocontenido que incluya:
- Navbar con nombre del alumno
- Sidebar izquierdo para herramientas
- Área central de visualización (2D + 3D toggle)
- Panel derecho de propiedades
- Footer con prompt maestro documentado`}
          </div>
        </details>

        {/* GUIDES HELPER TO MEETS FEW-SHOT TOOLTIPS AND IN-CONTEXT LEARNING */}
        <section className="bg-slate-950/40 p-4 border border-slate-850 rounded-xl flex flex-col gap-3">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold font-mono text-xs uppercase tracking-wide">
            <Info className="w-4 h-4 text-emerald-400" />
            <span>Guía de Prompting Avanzado (ICL & Few-Shot)</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed mb-1.5">
            A continuación se exponen ejemplos clave (few-shot) de cómo funciona nuestro motor de traducción de lenguaje de diseño y toma de decisiones bioclimáticas del <strong>Arquitecto IA de CasaForge Sostenible</strong>. Estos demuestran las técnicas aplicadas:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {FEW_SHOT_EXAMPLES.map((example, i) => (
              <div key={i} className="bg-slate-900/60 p-3 rounded-lg border border-slate-800 text-[10px] flex flex-col gap-2">
                <span className="font-bold text-slate-200 block border-b border-slate-805 pb-1 mb-1">{example.title}</span>
                <span className="text-slate-400 leading-tight"><strong>Input de Usuario:</strong> "{example.input}"</span>
                <span className="text-emerald-400 font-mono leading-tight"><strong>Pensamiento CoT IA:</strong> {example.reasoning.slice(0, 3).join(' ➔ ')} ...</span>
                <span className="text-[9px] bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 text-emerald-400 block truncate">
                  {example.ecoImpact}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* BRAND COPYRIGHT STATEMENT WITH STUDENT FULL NAME */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-850 pt-4" id="footer-branding">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">© 2026 CasaForge AI. Todos los derechos reservados.</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-slate-500 uppercase tracking-widest text-[10px] font-mono">Arquitecto Principal:</span>
            <span className="text-slate-100 font-bold tracking-tight bg-slate-950 border border-slate-850 px-2 py-1 rounded text-emerald-400">
              Fernanda Monserrat Flores Garay
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
