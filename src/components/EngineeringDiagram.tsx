import type {DiagramId} from '../types/exam';

interface EngineeringDiagramProps {
  diagramId: DiagramId;
}

/**
 * Clean, crisp blueprint-style SVG diagrams illustrating problem geometry
 * so learners who graduated years ago can immediately picture what's happening.
 */
export function EngineeringDiagram({diagramId}: EngineeringDiagramProps) {
  switch (diagramId) {
    case 'consolidation-drainage':
      return (
        <svg viewBox="0 0 460 155" className="w-full max-w-md h-auto mx-auto" role="img" aria-label="مقایسه زهکشی یک‌طرفه و دوطرفه خاک رس">
          <defs>
            <marker id="arrowBlue" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#0F766E" />
            </marker>
          </defs>
          {/* Left: One-way drainage */}
          <text x="115" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A">حالت ۱: زهکشی یک‌طرفه (مسیر = H)</text>
          <rect x="45" y="34" width="140" height="14" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1" />
          <text x="115" y="45" textAnchor="middle" fontSize="9.5" fill="#0F766E">ماسه (آب راحت رد میشه)</text>
          <rect x="45" y="48" width="140" height="72" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.2" />
          <text x="115" y="88" textAnchor="middle" fontSize="11" fontWeight="600" fill="#78350F">رس اشباع (ضخامت H)</text>
          <rect x="45" y="120" width="140" height="16" fill="#E2E8F0" stroke="#475569" strokeWidth="1" />
          <text x="115" y="132" textAnchor="middle" fontSize="9.5" fill="#0F172A">سنگ (بسته، آب نمیره)</text>
          <line x1="72" y1="114" x2="72" y2="52" stroke="#0F766E" strokeWidth="1.8" strokeDasharray="3 2" markerEnd="url(#arrowBlue)" />
          <line x1="158" y1="114" x2="158" y2="52" stroke="#0F766E" strokeWidth="1.8" strokeDasharray="3 2" markerEnd="url(#arrowBlue)" />
          <text x="34" y="86" textAnchor="end" fontSize="10" fontWeight="600" fill="#0F766E">H</text>
          <line x1="38" y1="48" x2="38" y2="120" stroke="#0F766E" strokeWidth="1" />

          {/* Right: Two-way drainage */}
          <text x="345" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A">حالت ۲: زهکشی دوطرفه (مسیر = H/2)</text>
          <rect x="275" y="34" width="140" height="14" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1" />
          <text x="345" y="45" textAnchor="middle" fontSize="9.5" fill="#0F766E">ماسه (راه خروج بالا)</text>
          <rect x="275" y="48" width="140" height="72" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.2" />
          <line x1="275" y1="84" x2="415" y2="84" stroke="#B45309" strokeWidth="1" strokeDasharray="4 3" />
          <text x="345" y="79" textAnchor="middle" fontSize="10" fontWeight="600" fill="#78350F">نصف بالا ← رو به بالا</text>
          <text x="345" y="103" textAnchor="middle" fontSize="10" fontWeight="600" fill="#78350F">نصف پایین ← رو به پایین</text>
          <rect x="275" y="120" width="140" height="16" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1" />
          <text x="345" y="132" textAnchor="middle" fontSize="9.5" fill="#0F766E">ماسه (راه خروج پایین)</text>
          <line x1="292" y1="82" x2="292" y2="52" stroke="#0F766E" strokeWidth="1.8" markerEnd="url(#arrowBlue)" />
          <line x1="292" y1="86" x2="292" y2="116" stroke="#0F766E" strokeWidth="1.8" markerEnd="url(#arrowBlue)" />
          <text x="424" y="69" fontSize="9.5" fontWeight="600" fill="#0F766E">H/2</text>
          <line x1="420" y1="48" x2="420" y2="84" stroke="#0F766E" strokeWidth="1" />
        </svg>
      );

    case 'window-optimization-1405':
      return (
        <svg viewBox="0 0 320 155" className="w-full max-w-xs h-auto mx-auto" role="img" aria-label="شکل پنجره مستطیلی با سقف نیم‌دایره">
          <path d="M 105 70 A 55 55 0 0 1 215 70 L 215 128 L 105 128 Z" fill="#F0FDFA" stroke="#0F766E" strokeWidth="2" />
          <line x1="105" y1="70" x2="215" y2="70" stroke="#0F766E" strokeWidth="1.2" strokeDasharray="4 3" />
          <circle cx="160" cy="70" r="2.5" fill="#0F766E" />
          <line x1="160" y1="70" x2="198" y2="32" stroke="#B45309" strokeWidth="1.6" />
          <text x="184" y="57" fontSize="11" fontWeight="700" fill="#B45309">r</text>
          <text x="160" y="145" textAnchor="middle" fontSize="11" fill="#0F172A">عرض = 2r</text>
          <text x="228" y="102" fontSize="11" fontWeight="700" fill="#0F766E">y = ?</text>
          <text x="160" y="104" textAnchor="middle" fontSize="10" fill="#475569">بیشینه نوردهی وقتی y = r</text>
        </svg>
      );

    case 'torsion-composite-1405':
      return (
        <svg viewBox="0 0 340 150" className="w-full max-w-xs h-auto mx-auto" role="img" aria-label="مقطع مدور مرکب هسته و پوسته تحت پیچش">
          <circle cx="145" cy="75" r="56" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.8" />
          <circle cx="145" cy="75" r="28" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.6" />
          <line x1="145" y1="75" x2="173" y2="75" stroke="#B45309" strokeWidth="1.5" />
          <line x1="145" y1="75" x2="145" y2="19" stroke="#0F766E" strokeWidth="1.5" />
          <text x="159" y="70" textAnchor="middle" fontSize="10" fontWeight="700" fill="#78350F">2cm</text>
          <text x="132" y="45" textAnchor="end" fontSize="10" fontWeight="700" fill="#0F766E">4cm</text>
          <rect x="220" y="42" width="12" height="12" fill="#FFFBEB" stroke="#B45309" />
          <text x="238" y="52" fontSize="10.5" fill="#0F172A">هسته: G₁ = 25 GPa</text>
          <rect x="220" y="68" width="12" height="12" fill="#E2E8F0" stroke="#0F172A" />
          <text x="238" y="78" fontSize="10.5" fill="#0F172A">پوسته: G₂ = 75 GPa</text>
          <text x="220" y="106" fontSize="9.5" fontWeight="600" fill="#0F766E">زاویه پیچش (θ) هر دو یکی است</text>
        </svg>
      );

    case 'mohr-plane-stress':
      return (
        <svg viewBox="0 0 360 150" className="w-full max-w-sm h-auto mx-auto" role="img" aria-label="المان تنش مسطح با تنش‌های عمودی و برشی">
          <defs>
            <marker id="arrDark" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#0F172A" />
            </marker>
            <marker id="arrAmb" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#B45309" />
            </marker>
          </defs>
          <rect x="135" y="40" width="90" height="70" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
          <line x1="225" y1="75" x2="275" y2="75" stroke="#0F172A" strokeWidth="1.8" markerEnd="url(#arrDark)" />
          <line x1="135" y1="75" x2="85" y2="75" stroke="#0F172A" strokeWidth="1.8" markerEnd="url(#arrDark)" />
          <text x="282" y="79" fontSize="11" fontWeight="700" fill="#0F172A">+60</text>
          <text x="78" y="79" textAnchor="end" fontSize="11" fontWeight="700" fill="#0F172A">+60</text>
          <line x1="180" y1="12" x2="180" y2="38" stroke="#0F172A" strokeWidth="1.8" markerEnd="url(#arrDark)" />
          <line x1="180" y1="138" x2="180" y2="112" stroke="#0F172A" strokeWidth="1.8" markerEnd="url(#arrDark)" />
          <text x="190" y="24" fontSize="10.5" fontWeight="700" fill="#B91C1C">−20 (فشاری)</text>
          <line x1="231" y1="100" x2="231" y2="48" stroke="#B45309" strokeWidth="1.6" markerEnd="url(#arrAmb)" />
          <text x="239" y="54" fontSize="10" fontWeight="700" fill="#B45309">τ = 30</text>
        </svg>
      );

    case 'frame-sidesway-1405':
      return (
        <svg viewBox="0 0 340 155" className="w-full max-w-xs h-auto mx-auto" role="img" aria-label="قاب L شکل تحت بار افقی در B و قائم در C">
          <defs>
            <marker id="arrTeal" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#0F766E" />
            </marker>
          </defs>
          <line x1="85" y1="128" x2="135" y2="128" stroke="#0F172A" strokeWidth="2.5" />
          <line x1="110" y1="128" x2="110" y2="45" stroke="#0F172A" strokeWidth="4" />
          <line x1="110" y1="45" x2="245" y2="45" stroke="#0F172A" strokeWidth="4" />
          <circle cx="110" cy="45" r="4" fill="#0F766E" />
          <circle cx="245" cy="45" r="4" fill="#B45309" />
          <text x="110" y="146" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A">A (گیردار)</text>
          <text x="116" y="34" fontSize="11" fontWeight="700" fill="#0F766E">B</text>
          <text x="255" y="48" fontSize="11" fontWeight="700" fill="#B45309">C</text>
          <line x1="45" y1="45" x2="100" y2="45" stroke="#0F766E" strokeWidth="2" markerEnd="url(#arrTeal)" />
          <text x="68" y="36" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0F766E">P₁ (افقی)</text>
          <line x1="245" y1="10" x2="245" y2="37" stroke="#B45309" strokeWidth="2" markerEnd="url(#arrTeal)" />
          <text x="245" y="66" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#B45309">P₂ (قائم)</text>
        </svg>
      );

    case 'retaining-wall-active':
      return (
        <svg viewBox="0 0 430 155" className="w-full max-w-md h-auto mx-auto" role="img" aria-label="حرکت دیوار حائل به سمت خاک و دایره مور مقاوم">
          <defs>
            <marker id="arrRed" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#B91C1C" />
            </marker>
          </defs>
          {/* Wall */}
          <path d="M 55 125 L 95 125 L 95 35 L 78 35 L 78 112 L 55 112 Z" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.5" />
          <rect x="95" y="42" width="110" height="83" fill="#FFFBEB" stroke="#B45309" strokeWidth="1" />
          <line x1="42" y1="68" x2="72" y2="68" stroke="#B91C1C" strokeWidth="2" markerEnd="url(#arrRed)" />
          <text x="58" y="56" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#B91C1C">هل دادن دیوار</text>
          <text x="150" y="88" textAnchor="middle" fontSize="10.5" fill="#78350F">خاک فشرده می‌شود</text>
          <text x="150" y="104" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F766E">σ_h بالا می‌رود!</text>

          {/* Mohr axis */}
          <line x1="230" y1="120" x2="410" y2="120" stroke="#0F172A" strokeWidth="1.3" />
          <line x1="242" y1="128" x2="242" y2="22" stroke="#0F172A" strokeWidth="1.3" />
          <line x1="242" y1="120" x2="395" y2="30" stroke="#B45309" strokeWidth="1.3" strokeDasharray="4 2" />
          <text x="405" y="133" fontSize="10" fill="#0F172A">σ</text>
          <text x="234" y="25" fontSize="10" fill="#0F172A">τ</text>
          {/* Active circle (small, left) */}
          <circle cx="280" cy="120" r="14" fill="none" stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="2 2" />
          {/* Passive circle (big, right) */}
          <circle cx="344" cy="120" r="50" fill="#0F766E" fillOpacity="0.08" stroke="#0F766E" strokeWidth="2" />
          <circle cx="294" cy="120" r="3" fill="#B91C1C" />
          <text x="294" y="136" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#B91C1C">σ_v ثابت</text>
          <text x="360" y="86" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F766E">دایره مقاوم</text>
        </svg>
      );

    case 'buoyancy-three-liquids':
      return (
        <svg viewBox="0 0 360 165" className="w-full max-w-xs h-auto mx-auto" role="img" aria-label="مکعب شناور در سه لایه مایع مختلف">
          <rect x="75" y="20" width="160" height="44" fill="#F0FDFA" />
          <rect x="75" y="64" width="160" height="48" fill="#CCFBF1" />
          <rect x="75" y="112" width="160" height="40" fill="#99F6E4" />
          <path d="M 75 18 L 75 152 L 235 152 L 235 18" fill="none" stroke="#0F172A" strokeWidth="2" />
          <rect x="125" y="40" width="60" height="60" fill="#FFFBEB" stroke="#B45309" strokeWidth="2" />
          <text x="155" y="74" textAnchor="middle" fontSize="10" fontWeight="700" fill="#78350F">مکعب 10cm</text>
          <text x="245" y="45" fontSize="10" fill="#0F172A">SG₁ = 1 (4 cm)</text>
          <text x="245" y="90" fontSize="10" fill="#0F172A">SG₂ = 1.5 (6 cm)</text>
          <text x="245" y="135" fontSize="10" fontWeight="700" fill="#0F766E">SG₃ = 2 (هدف)</text>
        </svg>
      );

    case 'open-channel-bump':
      return (
        <svg viewBox="0 0 430 140" className="w-full max-w-md h-auto mx-auto" role="img" aria-label="تغییر شیب تند به تندتر و پروفیل S2">
          <path d="M 20 75 L 180 95 L 400 132" fill="none" stroke="#475569" strokeWidth="3" />
          <path d="M 20 42 L 180 62 L 400 99" fill="none" stroke="#B91C1C" strokeWidth="1.2" strokeDasharray="4 3" />
          <path d="M 180 82 L 400 119" fill="none" stroke="#15803D" strokeWidth="1.2" strokeDasharray="3 3" />
          <path d="M 20 58 L 180 78 Q 270 100 400 119" fill="none" stroke="#0F766E" strokeWidth="2.4" />
          <text x="80" y="38" fontSize="10" fill="#B91C1C" fontWeight="600">خط عمق بحرانی y_c</text>
          <text x="295" y="79" fontSize="10.5" fill="#0F766E" fontWeight="700">ناحیه ۲ ← پروفیل S₂</text>
          <text x="330" y="114" fontSize="9.5" fill="#15803D">y_n جدید</text>
        </svg>
      );

    case 'horizontal-curve-1405':
      return (
        <svg viewBox="0 0 380 130" className="w-full max-w-sm h-auto mx-auto" role="img" aria-label="مسیر مستقیم متصل به قوس دایره‌ای با کلوتوئید">
          <line x1="25" y1="100" x2="115" y2="100" stroke="#0F172A" strokeWidth="2.2" />
          <path d="M 115 100 Q 155 100 190 78" fill="none" stroke="#B45309" strokeWidth="3.2" />
          <path d="M 190 78 Q 250 38 340 42" fill="none" stroke="#0F766E" strokeWidth="2.5" />
          <circle cx="115" cy="100" r="3.5" fill="#B45309" />
          <circle cx="190" cy="78" r="3.5" fill="#0F766E" />
          <text x="68" y="118" textAnchor="middle" fontSize="10" fill="#475569">مسیر مستقیم (R = ∞)</text>
          <text x="155" y="70" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#B45309">کلوتوئید L_s</text>
          <text x="275" y="34" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0F766E">قوس دایره (R_c = 220m)</text>
        </svg>
      );

    case 'vertical-curve-1404':
      return (
        <svg viewBox="0 0 400 145" className="w-full max-w-sm h-auto mx-auto" role="img" aria-label="قوس قائم گنبدی با نقاط PVC و PVI">
          <line x1="50" y1="110" x2="200" y2="38" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1="200" y1="38" x2="350" y2="75" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="4 3" />
          <path d="M 50 110 Q 200 42 350 75" fill="none" stroke="#0F766E" strokeWidth="2.8" />
          <circle cx="50" cy="110" r="4" fill="#15803D" />
          <circle cx="200" cy="38" r="4" fill="#B45309" />
          <circle cx="350" cy="75" r="4" fill="#0F172A" />
          <text x="50" y="130" textAnchor="middle" fontSize="10" fontWeight="700" fill="#15803D">PVC (？)</text>
          <text x="200" y="25" textAnchor="middle" fontSize="10" fontWeight="700" fill="#B45309">PVI (1000m, 80m)</text>
          <text x="115" y="64" fontSize="10" fill="#475569">+4%</text>
          <text x="285" y="50" fontSize="10" fill="#475569">−2%</text>
          <line x1="50" y1="100" x2="200" y2="100" stroke="#475569" strokeWidth="1" />
          <text x="125" y="96" textAnchor="middle" fontSize="9.5" fill="#475569">L/2 = 150m</text>
        </svg>
      );

    default:
      return null;
  }
}
