export type BodyType = 'star' | 'terrestrial' | 'gas-giant' | 'ice-giant';

export interface AtmosphereGas {
  nameVi: string;
  formula: string;
  percent: number;
  color: string;
}

export interface MoonSpec {
  name: string;
  radius: number;
  distance: number;
  speed: number;
  color: string;
  inclination: number;
}

export interface CelestialBodyData {
  id: string;
  order: number; // 0 = Sun, 1..8 = Planets
  nameVi: string;
  nameEn: string;
  symbol: string;
  type: BodyType;
  typeLabelVi: string;
  taglineVi: string;
  summaryVi: string;
  accentColor: string;
  // Accurate NASA / JPL metrics
  diameterKm: number;
  massLabel: string;
  earthMassRatio: number;
  distanceMillionKm: number;
  distanceAU: number;
  orbitalPeriodDays: number;
  orbitalPeriodLabelVi: string;
  rotationPeriodHours: number; // negative = retrograde
  rotationPeriodLabelVi: string;
  axialTiltDeg: number;
  gravityMs2: number;
  meanTempC: number;
  tempRangeLabelVi: string;
  orbitalVelocityKms: number;
  escapeVelocityKms: number;
  moonsCount: number;
  notableMoons: string[];
  hasRings: boolean;
  atmosphere: AtmosphereGas[];
  funFacts: string[];
  explorationHighlightVi: string;
  sourceCitation: string;
  // 3D simulation geometry & orbit config
  orbitSceneRadius: number;
  orbitVisualRadius: number;
  lineupVisualRadius: number;
  orbitalAngularSpeed: number; // rad/s baseline at 1x
  initialAngle: number;
  orbitInclinationDeg: number;
  spinSpeed: number;
  moons: MoonSpec[];
}

export const CELESTIAL_BODIES: CelestialBodyData[] = [
  {
    id: 'sun',
    order: 0,
    nameVi: 'Mặt Trời',
    nameEn: 'Sun',
    symbol: '☉',
    type: 'star',
    typeLabelVi: 'Ngôi sao lùn vàng (G2V)',
    taglineVi: 'Trái tim năng lượng chiếm 99,86% tổng khối lượng Hệ Mặt Trời',
    summaryVi:
      'Mặt Trời là một quả cầu plasma khổng lồ nằm ở trung tâm Hệ Mặt Trời. Phản ứng tổng hợp hạt nhân biến Hydro thành Heli ở lõi tạo ra ánh sáng và nhiệt lượng duy trì sự sống trên Trái Đất.',
    accentColor: '#F59E0B',
    diameterKm: 1392700,
    massLabel: '1,9885 × 10³⁰ kg',
    earthMassRatio: 333000,
    distanceMillionKm: 0,
    distanceAU: 0,
    orbitalPeriodDays: 0,
    orbitalPeriodLabelVi: 'Trung tâm hệ (quay quanh Ngân Hà ~230 triệu năm)',
    rotationPeriodHours: 609.12,
    rotationPeriodLabelVi: '25,4 ngày (xích đạo)',
    axialTiltDeg: 7.25,
    gravityMs2: 274.0,
    meanTempC: 5500,
    tempRangeLabelVi: 'Quang cầu ~5.500°C · Lõi ~15.000.000°C',
    orbitalVelocityKms: 220,
    escapeVelocityKms: 617.7,
    moonsCount: 0,
    notableMoons: ['8 hành tinh & hàng triệu tiểu hành tinh'],
    hasRings: false,
    atmosphere: [
      { nameVi: 'Hydro', formula: 'H₂', percent: 73.46, color: '#F59E0B' },
      { nameVi: 'Heli', formula: 'He', percent: 24.85, color: '#FBBF24' },
      { nameVi: 'Oxy & Nguyên tố nặng', formula: 'O, C, Fe', percent: 1.69, color: '#F97316' },
    ],
    funFacts: [
      'Ánh sáng từ Mặt Trời mất khoảng 8 phút 20 giây để đi qua quãng đường 150 triệu km tới Trái Đất.',
      'Có thể xếp vừa khoảng 1,3 triệu Trái Đất vào bên trong thể tích của Mặt Trời.',
      'Mỗi giây, Mặt Trời chuyển hóa khoảng 600 triệu tấn Hydro thành Heli qua phản ứng nhiệt hạch.',
      'Gió Mặt Trời tương tác với từ trường Trái Đất tạo ra hiện tượng Cực quang tuyệt đẹp ở hai cực.',
    ],
    explorationHighlightVi:
      'Tàu Parker Solar Probe của NASA (phóng năm 2018) đã bay xuyên qua vành nhật hoa của Mặt Trời ở khoảng cách gần kỷ lục.',
    sourceCitation: 'NASA Solar System Exploration · JPL Sun Fact Sheet (nasa.gov)',
    orbitSceneRadius: 0,
    orbitVisualRadius: 5.2,
    lineupVisualRadius: 7.4,
    orbitalAngularSpeed: 0,
    initialAngle: 0,
    orbitInclinationDeg: 0,
    spinSpeed: 0.16,
    moons: [],
  },
  {
    id: 'mercury',
    order: 1,
    nameVi: 'Sao Thủy',
    nameEn: 'Mercury',
    symbol: '☿',
    type: 'terrestrial',
    typeLabelVi: 'Hành tinh đất đá',
    taglineVi: 'Hành tinh nhỏ nhất và chạy nhanh nhất quanh Mặt Trời',
    summaryVi:
      'Sao Thủy nằm gần Mặt Trời nhất và có kích thước chỉ lớn hơn Mặt Trăng một chút. Do hầu như không có khí quyển giữ nhiệt, bề mặt Sao Thủy trải qua mức chênh lệch nhiệt độ khắc nghiệt nhất Hệ Mặt Trời.',
    accentColor: '#94A3B8',
    diameterKm: 4879,
    massLabel: '0,330 × 10²⁴ kg',
    earthMassRatio: 0.055,
    distanceMillionKm: 57.9,
    distanceAU: 0.387,
    orbitalPeriodDays: 87.97,
    orbitalPeriodLabelVi: '87,97 ngày Trái Đất',
    rotationPeriodHours: 1407.6,
    rotationPeriodLabelVi: '58,65 ngày Trái Đất',
    axialTiltDeg: 0.03,
    gravityMs2: 3.7,
    meanTempC: 167,
    tempRangeLabelVi: '-180°C (đêm) đến +430°C (ngày)',
    orbitalVelocityKms: 47.36,
    escapeVelocityKms: 4.3,
    moonsCount: 0,
    notableMoons: ['Không có vệ tinh tự nhiên'],
    hasRings: false,
    atmosphere: [
      { nameVi: 'Oxy (ngoại quyển)', formula: 'O₂', percent: 42, color: '#38BDF8' },
      { nameVi: 'Natri', formula: 'Na', percent: 29, color: '#FACC15' },
      { nameVi: 'Hydro & Heli', formula: 'H₂, He', percent: 28, color: '#94A3B8' },
    ],
    funFacts: [
      'Dù gần Mặt Trời nhất, Sao Thủy không phải hành tinh nóng nhất (danh hiệu đó thuộc về Sao Kim).',
      'Một ngày Mặt Trời trên Sao Thủy (từ bình minh này tới bình minh tiếp theo) dài tới 176 ngày Trái Đất — dài gấp đôi một năm của nó!',
      'Lõi sắt của Sao Thủy chiếm tới ~85% bán kính hành tinh, khiến nó đặc gần bằng Trái Đất.',
      'Trong các hố va chạm sâu ở hai cực không bao giờ đón ánh nắng, tàu MESSENGER vẫn tìm thấy băng nước.',
    ],
    explorationHighlightVi:
      'Tàu MESSENGER (NASA) đã lập bản đồ toàn bộ Sao Thủy (2011–2015), và tàu liên hợp BepiColombo (ESA/JAXA) đang trên đường tới quỹ đạo hành tinh này.',
    sourceCitation: 'NASA JPL Planetary Fact Sheet · IAU',
    orbitSceneRadius: 9.5,
    orbitVisualRadius: 0.72,
    lineupVisualRadius: 0.65,
    orbitalAngularSpeed: 0.72,
    initialAngle: 0.8,
    orbitInclinationDeg: 7.0,
    spinSpeed: 0.14,
    moons: [],
  },
  {
    id: 'venus',
    order: 2,
    nameVi: 'Sao Kim',
    nameEn: 'Venus',
    symbol: '♀',
    type: 'terrestrial',
    typeLabelVi: 'Hành tinh đất đá',
    taglineVi: 'Hành tinh nóng nhất Hệ Mặt Trời với chuyển động tự quay ngược chiều',
    summaryVi:
      'Sao Kim thường được gọi là "chị em sinh đôi" của Trái Đất vì kích thước và khối lượng gần tương đương. Tuy nhiên, bầu khí quyển dày đặc khí CO₂ tạo hiệu ứng nhà kính cực đoan khiến nhiệt độ bề mặt đủ làm tan chảy chì.',
    accentColor: '#EAB308',
    diameterKm: 12104,
    massLabel: '4,87 × 10²⁴ kg',
    earthMassRatio: 0.815,
    distanceMillionKm: 108.2,
    distanceAU: 0.723,
    orbitalPeriodDays: 224.7,
    orbitalPeriodLabelVi: '224,70 ngày Trái Đất',
    rotationPeriodHours: -5832.5,
    rotationPeriodLabelVi: '243,02 ngày (quay ngược chiều)',
    axialTiltDeg: 177.36,
    gravityMs2: 8.87,
    meanTempC: 464,
    tempRangeLabelVi: 'Trung bình ~464°C cả ngày lẫn đêm',
    orbitalVelocityKms: 35.02,
    escapeVelocityKms: 10.36,
    moonsCount: 0,
    notableMoons: ['Không có vệ tinh tự nhiên'],
    hasRings: false,
    atmosphere: [
      { nameVi: 'Carbon Dioxide', formula: 'CO₂', percent: 96.5, color: '#F59E0B' },
      { nameVi: 'Nitơ', formula: 'N₂', percent: 3.5, color: '#94A3B8' },
    ],
    funFacts: [
      'Sao Kim tự quay theo chiều kim đồng hồ (ngược với Trái Đất), nên trên Sao Kim Mặt Trời mọc ở hướng Tây và lặn ở hướng Đông!',
      'Một ngày tự quay quanh trục của Sao Kim (243 ngày Trái Đất) dài hơn cả một năm quay quanh Mặt Trời của nó (225 ngày).',
      'Áp suất khí quyển trên bề mặt Sao Kim lớn gấp 92 lần Trái Đất — tương đương lặn sâu 900m dưới đáy đại dương.',
      'Đây là thiên thể sáng thứ ba trên bầu trời Trái Đất (chỉ sau Mặt Trời và Mặt Trăng), thường gọi là Sao Hôm hoặc Sao Mai.',
    ],
    explorationHighlightVi:
      'NASA đang chuẩn bị hai sứ mệnh mới VERITAS và DAVINCI để nghiên cứu địa chất và khí quyển Sao Kim trong thập kỷ tới.',
    sourceCitation: 'NASA JPL Planetary Fact Sheet · NASA Science',
    orbitSceneRadius: 13.5,
    orbitVisualRadius: 1.05,
    lineupVisualRadius: 1.15,
    orbitalAngularSpeed: 0.52,
    initialAngle: 2.3,
    orbitInclinationDeg: 3.4,
    spinSpeed: -0.09,
    moons: [],
  },
  {
    id: 'earth',
    order: 3,
    nameVi: 'Trái Đất',
    nameEn: 'Earth',
    symbol: '⊕',
    type: 'terrestrial',
    typeLabelVi: 'Hành tinh đất đá',
    taglineVi: 'Hành tinh xanh duy nhất được biết có đại dương lỏng và sự sống',
    summaryVi:
      'Trái Đất nằm trong "Vùng có thể sinh sống" (Habitable Zone) quanh Mặt Trời, nơi nước tồn tại ở trạng thái lỏng trên bề mặt. Từ trường mạnh mẽ và tầng ozone giúp bảo vệ sinh quyển khỏi bức xạ vũ trụ.',
    accentColor: '#38BDF8',
    diameterKm: 12756,
    massLabel: '5,972 × 10²⁴ kg',
    earthMassRatio: 1.0,
    distanceMillionKm: 149.6,
    distanceAU: 1.0,
    orbitalPeriodDays: 365.256,
    orbitalPeriodLabelVi: '365,26 ngày (1 năm)',
    rotationPeriodHours: 23.93,
    rotationPeriodLabelVi: '23 giờ 56 phút',
    axialTiltDeg: 23.44,
    gravityMs2: 9.81,
    meanTempC: 15,
    tempRangeLabelVi: '-89°C đến +56°C (trung bình 15°C)',
    orbitalVelocityKms: 29.78,
    escapeVelocityKms: 11.19,
    moonsCount: 1,
    notableMoons: ['Mặt Trăng (Moon / Luna)'],
    hasRings: false,
    atmosphere: [
      { nameVi: 'Nitơ', formula: 'N₂', percent: 78.08, color: '#38BDF8' },
      { nameVi: 'Oxy', formula: 'O₂', percent: 20.95, color: '#34D399' },
      { nameVi: 'Argon & CO₂', formula: 'Ar, CO₂', percent: 0.97, color: '#94A3B8' },
    ],
    funFacts: [
      'Trục nghiêng 23,44° của Trái Đất chính là nguyên nhân sinh ra 4 mùa Xuân, Hạ, Thu, Đông.',
      'Khoảng 71% bề mặt Trái Đất được bao phủ bởi đại dương nước lỏng, nhưng hơn 80% đáy biển vẫn chưa được khám phá hết.',
      'Trái Đất di chuyển quanh Mặt Trời với vận tốc trung bình 107.000 km/giờ — nhanh gấp ~30 lần tốc độ máy bay phản lực.',
      'Mặt Trăng đang từ từ rời xa Trái Đất khoảng 3,8 cm mỗi năm.',
    ],
    explorationHighlightVi:
      'Hệ thống vệ tinh quan sát Trái Đất của NASA (như Landsat, Terra, SWOT) theo dõi khí hậu, băng tan và mực nước biển theo thời gian thực.',
    sourceCitation: 'NASA Earth Observatory · JPL Planetary Fact Sheet',
    orbitSceneRadius: 18.2,
    orbitVisualRadius: 1.15,
    lineupVisualRadius: 1.25,
    orbitalAngularSpeed: 0.4,
    initialAngle: 4.1,
    orbitInclinationDeg: 0,
    spinSpeed: 0.72,
    moons: [
      {
        name: 'Mặt Trăng (Moon)',
        radius: 0.28,
        distance: 2.15,
        speed: 1.6,
        color: '#CBD5E1',
        inclination: 0.09,
      },
    ],
  },
  {
    id: 'mars',
    order: 4,
    nameVi: 'Sao Hỏa',
    nameEn: 'Mars',
    symbol: '♂',
    type: 'terrestrial',
    typeLabelVi: 'Hành tinh đất đá',
    taglineVi: 'Hành tinh Đỏ với ngọn núi lửa cao gấp 3 lần đỉnh Everest',
    summaryVi:
      'Sao Hỏa có sắc đỏ cam đặc trưng do lớp bụi oxit sắt (gỉ sắt) phủ khắp bề mặt. Hành tinh này có hai chỏm băng ở hai cực, nhiều hẻm núi khổng lồ và từng có sông hồ chảy trên bề mặt hàng tỷ năm trước.',
    accentColor: '#F97316',
    diameterKm: 6792,
    massLabel: '0,642 × 10²⁴ kg',
    earthMassRatio: 0.107,
    distanceMillionKm: 227.9,
    distanceAU: 1.524,
    orbitalPeriodDays: 686.98,
    orbitalPeriodLabelVi: '687 ngày (1,88 năm Trái Đất)',
    rotationPeriodHours: 24.62,
    rotationPeriodLabelVi: '24 giờ 37 phút',
    axialTiltDeg: 25.19,
    gravityMs2: 3.71,
    meanTempC: -65,
    tempRangeLabelVi: '-140°C đến +20°C (trung bình -65°C)',
    orbitalVelocityKms: 24.07,
    escapeVelocityKms: 5.03,
    moonsCount: 2,
    notableMoons: ['Phobos', 'Deimos'],
    hasRings: false,
    atmosphere: [
      { nameVi: 'Carbon Dioxide', formula: 'CO₂', percent: 95.3, color: '#F97316' },
      { nameVi: 'Nitơ', formula: 'N₂', percent: 2.6, color: '#94A3B8' },
      { nameVi: 'Argon', formula: 'Ar', percent: 1.9, color: '#64748B' },
    ],
    funFacts: [
      'Núi lửa Olympus Mons trên Sao Hỏa cao tới 21,9 km — cao gần gấp 2,5 lần đỉnh Everest và rộng bằng diện tích nước Pháp.',
      'Hẻm núi Valles Marineris dài hơn 4.000 km; nếu đặt lên Trái Đất, nó trải dài từ bờ Đông sang bờ Tây nước Mỹ.',
      'Trọng lực trên Sao Hỏa chỉ bằng 38% Trái Đất: nếu bạn nhảy cao 1 m ở Trái Đất, trên Sao Hỏa bạn có thể nhảy cao tới 2,6 m!',
      'Hoàng hôn trên Sao Hỏa có màu xanh lam dịu thay vì màu đỏ cam như ở Trái Đất do cách hạt bụi mịn tán xạ ánh sáng.',
    ],
    explorationHighlightVi:
      'Xe tự hành Perseverance cùng trực thăng Ingenuity (NASA) đang thu thập mẫu đất đá tại miệng hố Jezero để tìm dấu vết vi sinh vật cổ đại.',
    sourceCitation: 'NASA Mars Exploration Program · JPL Fact Sheet',
    orbitSceneRadius: 23.2,
    orbitVisualRadius: 0.88,
    lineupVisualRadius: 0.82,
    orbitalAngularSpeed: 0.31,
    initialAngle: 5.4,
    orbitInclinationDeg: 1.85,
    spinSpeed: 0.68,
    moons: [
      {
        name: 'Phobos',
        radius: 0.14,
        distance: 1.48,
        speed: 2.4,
        color: '#A8A29E',
        inclination: 0.04,
      },
      {
        name: 'Deimos',
        radius: 0.1,
        distance: 1.95,
        speed: 1.4,
        color: '#78716C',
        inclination: 0.08,
      },
    ],
  },
  {
    id: 'jupiter',
    order: 5,
    nameVi: 'Sao Mộc',
    nameEn: 'Jupiter',
    symbol: '♃',
    type: 'gas-giant',
    typeLabelVi: 'Hành tinh khí khổng lồ',
    taglineVi: 'Vua của các hành tinh với Vết Đỏ Lớn lớn hơn cả Trái Đất',
    summaryVi:
      'Sao Mộc là hành tinh lớn nhất Hệ Mặt Trời — khối lượng của nó lớn gấp 2,5 lần tổng khối lượng của tất cả 7 hành tinh còn lại cộng lại. Không có bề mặt rắn, Sao Mộc cấu tạo chủ yếu từ khí Hydro và Heli xoáy cuộn dữ dội.',
    accentColor: '#FB923C',
    diameterKm: 142984,
    massLabel: '1.898 × 10²⁴ kg',
    earthMassRatio: 317.8,
    distanceMillionKm: 778.5,
    distanceAU: 5.204,
    orbitalPeriodDays: 4332.59,
    orbitalPeriodLabelVi: '11,86 năm Trái Đất',
    rotationPeriodHours: 9.93,
    rotationPeriodLabelVi: '9 giờ 55 phút (nhanh nhất hệ)',
    axialTiltDeg: 3.13,
    gravityMs2: 24.79,
    meanTempC: -110,
    tempRangeLabelVi: 'Tầng mây trên ~-110°C',
    orbitalVelocityKms: 13.07,
    escapeVelocityKms: 59.5,
    moonsCount: 95,
    notableMoons: ['Io', 'Europa', 'Ganymede', 'Callisto'],
    hasRings: true,
    atmosphere: [
      { nameVi: 'Hydro', formula: 'H₂', percent: 89.8, color: '#FB923C' },
      { nameVi: 'Heli', formula: 'He', percent: 10.2, color: '#FDE68A' },
    ],
    funFacts: [
      'Cơn bão Vết Đỏ Lớn (Great Red Spot) trên Sao Mộc là siêu bão xoáy nghịch đã tồn tại hơn 300 năm với kích thước rộng hơn Trái Đất.',
      'Dù to lớn nhất nhưng Sao Mộc tự quay nhanh nhất Hệ Mặt Trời: một ngày chỉ dài gần 10 giờ, khiến hành tinh hơi dẹt ở hai cực.',
      'Mặt trăng Ganymede của Sao Mộc là vệ tinh tự nhiên lớn nhất Hệ Mặt Trời — thậm chí lớn hơn cả Sao Thủy!',
      'Dưới lớp băng dày của mặt trăng Europa ẩn chứa một đại dương nước mặn khổng lồ — ứng cử viên hàng đầu để tìm sự sống ngoài Trái Đất.',
    ],
    explorationHighlightVi:
      'Tàu Juno (NASA) đang bay quanh cực Sao Mộc từ năm 2016, còn tàu Europa Clipper vừa được phóng để thám hiểm đại dương ngầm trên Europa.',
    sourceCitation: 'NASA Solar System Exploration · JPL Fact Sheet (95 moons confirmed)',
    orbitSceneRadius: 32.5,
    orbitVisualRadius: 2.55,
    lineupVisualRadius: 3.45,
    orbitalAngularSpeed: 0.18,
    initialAngle: 1.5,
    orbitInclinationDeg: 1.3,
    spinSpeed: 1.35,
    moons: [
      { name: 'Io', radius: 0.22, distance: 3.55, speed: 1.9, color: '#FACC15', inclination: 0.02 },
      { name: 'Europa', radius: 0.19, distance: 4.15, speed: 1.4, color: '#E2E8F0', inclination: 0.03 },
      { name: 'Ganymede', radius: 0.29, distance: 4.9, speed: 0.95, color: '#94A3B8', inclination: 0.04 },
    ],
  },
  {
    id: 'saturn',
    order: 6,
    nameVi: 'Sao Thổ',
    nameEn: 'Saturn',
    symbol: '♄',
    type: 'gas-giant',
    typeLabelVi: 'Hành tinh khí khổng lồ',
    taglineVi: 'Viên ngọc của Hệ Mặt Trời với hệ vành đai băng đá ngoạn mục',
    summaryVi:
      'Sao Thổ nổi tiếng với hệ thống vành đai tráng lệ gồm hàng tỷ mảnh băng và đá phản chiếu ánh sáng Mặt Trời. Đây cũng là hành tinh có khối lượng riêng nhỏ nhất Hệ Mặt Trời — nhẹ hơn cả nước.',
    accentColor: '#FBBF24',
    diameterKm: 120536,
    massLabel: '568 × 10²⁴ kg',
    earthMassRatio: 95.16,
    distanceMillionKm: 1434,
    distanceAU: 9.582,
    orbitalPeriodDays: 10759,
    orbitalPeriodLabelVi: '29,45 năm Trái Đất',
    rotationPeriodHours: 10.7,
    rotationPeriodLabelVi: '10 giờ 42 phút',
    axialTiltDeg: 26.73,
    gravityMs2: 10.44,
    meanTempC: -140,
    tempRangeLabelVi: 'Tầng mây trên ~-140°C',
    orbitalVelocityKms: 9.68,
    escapeVelocityKms: 35.5,
    moonsCount: 146,
    notableMoons: ['Titan', 'Enceladus', 'Mimas', 'Rhea'],
    hasRings: true,
    atmosphere: [
      { nameVi: 'Hydro', formula: 'H₂', percent: 96.3, color: '#FBBF24' },
      { nameVi: 'Heli', formula: 'He', percent: 3.25, color: '#FEF08A' },
    ],
    funFacts: [
      'Khối lượng riêng trung bình của Sao Thổ chỉ khoảng 0,687 g/cm³ (nhẹ hơn nước 1,0 g/cm³) — về lý thuyết nó có thể nổi trên mặt nước!',
      'Vành đai chính của Sao Thổ trải rộng hơn 282.000 km nhưng độ dày trung bình chỉ khoảng 10 đến 30 mét.',
      'Ở cực Bắc của Sao Thổ tồn tại một dòng xoáy khí quyển hình lục giác đều khổng lồ rộng hơn 29.000 km.',
      'Mặt trăng Titan là vệ tinh duy nhất trong Hệ Mặt Trời có bầu khí quyển dày đặc và các hồ chứa metan, etan lỏng.',
    ],
    explorationHighlightVi:
      'Sứ mệnh Cassini–Huygens (NASA/ESA) đã khám phá Sao Thổ suốt 13 năm (2004–2017); tàu bay Dragonfly sẽ tới Titan vào thập niên 2030.',
    sourceCitation: 'NASA Solar System Exploration · JPL Fact Sheet (146 moons confirmed)',
    orbitSceneRadius: 43.0,
    orbitVisualRadius: 2.15,
    lineupVisualRadius: 2.95,
    orbitalAngularSpeed: 0.125,
    initialAngle: 3.3,
    orbitInclinationDeg: 2.49,
    spinSpeed: 1.2,
    moons: [
      { name: 'Enceladus', radius: 0.16, distance: 4.5, speed: 1.5, color: '#F1F5F9', inclination: 0.03 },
      { name: 'Titan', radius: 0.28, distance: 5.3, speed: 0.85, color: '#F59E0B', inclination: 0.05 },
    ],
  },
  {
    id: 'uranus',
    order: 7,
    nameVi: 'Sao Thiên Vương',
    nameEn: 'Uranus',
    symbol: '♅',
    type: 'ice-giant',
    typeLabelVi: 'Hành tinh băng khổng lồ',
    taglineVi: 'Hành tinh "nằm nghiêng" lăn trên quỹ đạo với trục quay gần 98°',
    summaryVi:
      'Sao Thiên Vương có màu xanh ngọc lam dịu mắt nhờ khí Metan trong khí quyển hấp thụ ánh sáng đỏ. Khác biệt lớn nhất của hành tinh này là độ nghiêng trục tới 97,77°, khiến nó như đang lăn ngang trên mặt phẳng quỹ đạo.',
    accentColor: '#22D3EE',
    diameterKm: 51118,
    massLabel: '86,8 × 10²⁴ kg',
    earthMassRatio: 14.54,
    distanceMillionKm: 2871,
    distanceAU: 19.201,
    orbitalPeriodDays: 30688.5,
    orbitalPeriodLabelVi: '84,02 năm Trái Đất',
    rotationPeriodHours: -17.24,
    rotationPeriodLabelVi: '17 giờ 14 phút (quay ngược)',
    axialTiltDeg: 97.77,
    gravityMs2: 8.69,
    meanTempC: -195,
    tempRangeLabelVi: 'Lạnh nhất tới -224°C',
    orbitalVelocityKms: 6.8,
    escapeVelocityKms: 21.3,
    moonsCount: 28,
    notableMoons: ['Titania', 'Oberon', 'Miranda', 'Ariel'],
    hasRings: true,
    atmosphere: [
      { nameVi: 'Hydro', formula: 'H₂', percent: 82.5, color: '#22D3EE' },
      { nameVi: 'Heli', formula: 'He', percent: 15.2, color: '#A5F3FC' },
      { nameVi: 'Metan', formula: 'CH₄', percent: 2.3, color: '#06B6D4' },
    ],
    funFacts: [
      'Vì trục nghiêng gần 98°, mỗi cực của Sao Thiên Vương đón ánh nắng liên tục suốt 42 năm rồi chìm vào bóng đêm suốt 42 năm tiếp theo!',
      'Các nhà khoa học dự đoán sâu bên dưới lớp phủ băng áp suất cực cao có thể xảy ra hiện tượng "mưa kim cương".',
      'Sao Thiên Vương có hệ thống 13 vành đai mảnh và tối màu xoay gần như thẳng đứng so với quỹ đạo.',
      'Tên các mặt trăng của Sao Thiên Vương được đặt theo nhân vật trong các vở kịch của William Shakespeare và thơ của Alexander Pope.',
    ],
    explorationHighlightVi:
      'Tàu Voyager 2 (NASA) là con tàu vũ trụ duy nhất từng bay ngang qua Sao Thiên Vương vào tháng 1/1986.',
    sourceCitation: 'NASA JPL Planetary Fact Sheet · IAU (28 moons confirmed)',
    orbitSceneRadius: 53.0,
    orbitVisualRadius: 1.55,
    lineupVisualRadius: 1.95,
    orbitalAngularSpeed: 0.085,
    initialAngle: 5.0,
    orbitInclinationDeg: 0.77,
    spinSpeed: -0.92,
    moons: [
      { name: 'Titania', radius: 0.16, distance: 2.75, speed: 1.2, color: '#CBD5E1', inclination: 1.4 },
    ],
  },
  {
    id: 'neptune',
    order: 8,
    nameVi: 'Sao Hải Vương',
    nameEn: 'Neptune',
    symbol: '♆',
    type: 'ice-giant',
    typeLabelVi: 'Hành tinh băng khổng lồ',
    taglineVi: 'Hành tinh xa nhất với những cơn gió siêu thanh nhanh hơn 2.000 km/h',
    summaryVi:
      'Sao Hải Vương là hành tinh thứ tám và xa Mặt Trời nhất trong Hệ Mặt Trời. Đây là hành tinh đầu tiên được tìm ra bằng tính toán toán học trước khi được quan sát trực tiếp qua kính thiên văn vào năm 1846.',
    accentColor: '#3B82F6',
    diameterKm: 49528,
    massLabel: '102 × 10²⁴ kg',
    earthMassRatio: 17.15,
    distanceMillionKm: 4495,
    distanceAU: 30.047,
    orbitalPeriodDays: 60195,
    orbitalPeriodLabelVi: '164,8 năm Trái Đất',
    rotationPeriodHours: 16.11,
    rotationPeriodLabelVi: '16 giờ 06 phút',
    axialTiltDeg: 28.32,
    gravityMs2: 11.15,
    meanTempC: -200,
    tempRangeLabelVi: 'Tầng mây trên ~-200°C',
    orbitalVelocityKms: 5.43,
    escapeVelocityKms: 23.5,
    moonsCount: 16,
    notableMoons: ['Triton', 'Proteus', 'Nereid'],
    hasRings: true,
    atmosphere: [
      { nameVi: 'Hydro', formula: 'H₂', percent: 80.0, color: '#3B82F6' },
      { nameVi: 'Heli', formula: 'He', percent: 19.0, color: '#93C5FD' },
      { nameVi: 'Metan', formula: 'CH₄', percent: 1.5, color: '#1D4ED8' },
    ],
    funFacts: [
      'Gió trên Sao Hải Vương đạt tốc độ hơn 2.100 km/h — nhanh gấp 1,7 lần tốc độ âm thanh trong không khí Trái Đất!',
      'Từ lúc được phát hiện năm 1846 đến năm 2011, Sao Hải Vương mới hoàn thành đúng 1 vòng quay đầu tiên quanh Mặt Trời (164,8 năm).',
      'Mặt trăng lớn nhất của nó là Triton quay ngược chiều tự quay của Sao Hải Vương và phun ra các mạch băng Nitơ lạnh giá.',
      'Khoảng cách từ Mặt Trời tới Sao Hải Vương xa gấp 30 lần khoảng cách Trái Đất – Mặt Trời (30 AU); ánh nắng ở đây yếu hơn 900 lần.',
    ],
    explorationHighlightVi:
      'Voyager 2 bay qua Sao Hải Vương năm 1989 và phát hiện Vết Tối Lớn cùng những đám mây băng metan bay cao trên tầng khí quyển xanh thẫm.',
    sourceCitation: 'NASA Solar System Exploration · JPL Fact Sheet (16 moons confirmed)',
    orbitSceneRadius: 62.5,
    orbitVisualRadius: 1.5,
    lineupVisualRadius: 1.88,
    orbitalAngularSpeed: 0.06,
    initialAngle: 0.25,
    orbitInclinationDeg: 1.77,
    spinSpeed: 0.96,
    moons: [
      { name: 'Triton', radius: 0.18, distance: 2.65, speed: -1.15, color: '#BAE6FD', inclination: 0.35 },
    ],
  },
];

export interface QuizQuestion {
  id: string;
  level: 'THCS' | 'THPT';
  category: 'Nhận diện' | 'Vật lý Quỹ đạo' | 'Khám phá NASA';
  clues: string[];
  question: string;
  options: { id: string; label: string }[];
  correctId: string;
  explanation: string;
  targetBodyId?: string;
}

export const SPACE_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    level: 'THCS',
    category: 'Nhận diện',
    clues: [
      'Gần Mặt Trời thứ 2 nhưng lại là hành tinh nóng nhất Hệ Mặt Trời (~464°C).',
      'Quay quanh trục ngược chiều với đa số các hành tinh khác.',
    ],
    question: 'Hành tinh nào được mệnh danh là Sao Hôm / Sao Mai và có hiệu ứng nhà kính cực đoan?',
    options: [
      { id: 'mercury', label: 'Sao Thủy (Mercury)' },
      { id: 'venus', label: 'Sao Kim (Venus)' },
      { id: 'mars', label: 'Sao Hỏa (Mars)' },
      { id: 'jupiter', label: 'Sao Mộc (Jupiter)' },
    ],
    correctId: 'venus',
    explanation:
      'Sao Kim có bầu khí quyển chứa tới 96,5% CO₂ giữ nhiệt cực mạnh, khiến nhiệt độ đạt ~464°C — nóng hơn cả Sao Thủy dù ở xa Mặt Trời hơn.',
    targetBodyId: 'venus',
  },
  {
    id: 'q2',
    level: 'THCS',
    category: 'Nhận diện',
    clues: [
      'Khối lượng riêng trung bình 0,687 g/cm³ — nhẹ hơn nước.',
      'Sở hữu 146 vệ tinh tự nhiên đã được xác nhận và hệ vành đai băng rộng lớn.',
    ],
    question: 'Hành tinh nào nhẹ hơn nước và có vành đai băng đá nổi bật nhất?',
    options: [
      { id: 'jupiter', label: 'Sao Mộc (Jupiter)' },
      { id: 'saturn', label: 'Sao Thổ (Saturn)' },
      { id: 'uranus', label: 'Sao Thiên Vương (Uranus)' },
      { id: 'neptune', label: 'Sao Hải Vương (Neptune)' },
    ],
    correctId: 'saturn',
    explanation:
      'Sao Thổ chủ yếu cấu tạo từ khí Hydro và Heli mật độ thấp nên khối lượng riêng nhỏ hơn 1 g/cm³. Hệ vành đai của nó rộng hơn 282.000 km.',
    targetBodyId: 'saturn',
  },
  {
    id: 'q3',
    level: 'THCS',
    category: 'Khám phá NASA',
    clues: [
      'Trọng lực bề mặt xấp xỉ 3,71 m/s² (bằng 38% Trái Đất).',
      'Có ngọn núi lửa Olympus Mons cao 21,9 km và hai vệ tinh nhỏ Phobos, Deimos.',
    ],
    question: 'Xe tự hành Perseverance của NASA đang làm nhiệm vụ tìm dấu vết sự sống cổ đại trên hành tinh nào?',
    options: [
      { id: 'mercury', label: 'Sao Thủy (Mercury)' },
      { id: 'mars', label: 'Sao Hỏa (Mars)' },
      { id: 'earth', label: 'Trái Đất (Earth)' },
      { id: 'venus', label: 'Sao Kim (Venus)' },
    ],
    correctId: 'mars',
    explanation:
      'Tàu Perseverance hạ cánh xuống miệng hố Jezero trên Sao Hỏa năm 2021 để phân tích trầm tích hồ cổ đại và thu thập mẫu đất đá.',
    targetBodyId: 'mars',
  },
  {
    id: 'q4',
    level: 'THPT',
    category: 'Vật lý Quỹ đạo',
    clues: [
      'Theo định luật III Kepler: T² tỷ lệ thuận với a³ (T tính bằng năm, a tính bằng AU).',
      'Khoảng cách trung bình từ Sao Mộc tới Mặt Trời khoảng 5,204 AU.',
    ],
    question: 'Chu kỳ quay quanh Mặt Trời của Sao Mộc xấp xỉ bao nhiêu năm Trái Đất?',
    options: [
      { id: 'a', label: '1,88 năm' },
      { id: 'b', label: '5,20 năm' },
      { id: 'c', label: '11,86 năm' },
      { id: 'd', label: '29,45 năm' },
    ],
    correctId: 'c',
    explanation:
      'Áp dụng định luật III Kepler: T = √(a³) ≈ √(5,204³) ≈ √140,9 ≈ 11,87 năm (dữ liệu NASA đo được là 11,86 năm).',
    targetBodyId: 'jupiter',
  },
  {
    id: 'q5',
    level: 'THPT',
    category: 'Vật lý Quỹ đạo',
    clues: [
      'Độ nghiêng trục quay đạt 97,77°, khiến mặt phẳng xích đạo gần như vuông góc với mặt phẳng quỹ đạo.',
      'Mỗi cực có 42 năm ban ngày liên tiếp và 42 năm ban đêm.',
    ],
    question: 'Hành tinh băng khổng lồ nào có trục tự quay nghiêng gần như nằm ngang?',
    options: [
      { id: 'uranus', label: 'Sao Thiên Vương (Uranus)' },
      { id: 'neptune', label: 'Sao Hải Vương (Neptune)' },
      { id: 'saturn', label: 'Sao Thổ (Saturn)' },
      { id: 'venus', label: 'Sao Kim (Venus)' },
    ],
    correctId: 'uranus',
    explanation:
      'Các nhà thiên văn cho rằng một vụ va chạm với tiền hành tinh cỡ Trái Đất trong thời kỳ sơ khai đã làm trục của Sao Thiên Vương nghiêng tới 97,77°.',
    targetBodyId: 'uranus',
  },
  {
    id: 'q6',
    level: 'THPT',
    category: 'Khám phá NASA',
    clues: [
      'Được tìm ra nhờ tính toán nhiễu loạn hấp dẫn trên quỹ đạo Sao Thiên Vương năm 1846.',
      'Tốc độ gió đạt hơn 2.100 km/h và cách Mặt Trời ~30 AU.',
    ],
    question: 'Hành tinh đầu tiên trong lịch sử được phát hiện bằng toán học trước khi nhìn thấy qua kính thiên văn là?',
    options: [
      { id: 'uranus', label: 'Sao Thiên Vương (Uranus)' },
      { id: 'neptune', label: 'Sao Hải Vương (Neptune)' },
      { id: 'mercury', label: 'Sao Thủy (Mercury)' },
      { id: 'saturn', label: 'Sao Thổ (Saturn)' },
    ],
    correctId: 'neptune',
    explanation:
      'Urbain Le Verrier và John Couch Adams đã tính toán vị trí của Sao Hải Vương từ sai lệch quỹ đạo Sao Thiên Vương, giúp Johann Galle quan sát thấy nó năm 1846.',
    targetBodyId: 'neptune',
  },
  {
    id: 'q7',
    level: 'THCS',
    category: 'Vật lý Quỹ đạo',
    clues: [
      'Đơn vị Thiên văn (1 AU) bằng khoảng cách trung bình từ Trái Đất đến Mặt Trời (~149,6 triệu km).',
      'Ánh sáng truyền trong chân không với vận tốc ~300.000 km/s.',
    ],
    question: 'Ánh sáng từ Mặt Trời mất khoảng bao lâu để truyền tới Trái Đất?',
    options: [
      { id: 'a', label: 'Khoảng 1,3 giây' },
      { id: 'b', label: 'Khoảng 8 phút 20 giây' },
      { id: 'c', label: 'Khoảng 43 phút' },
      { id: 'd', label: 'Khoảng 4,2 giờ' },
    ],
    correctId: 'b',
    explanation:
      'Thời gian t = s / v = 149.600.000 km / 299.792 km/s ≈ 499 giây ≈ 8 phút 19 giây. Nghĩa là ta luôn nhìn thấy Mặt Trời ở trạng thái của hơn 8 phút trước!',
    targetBodyId: 'sun',
  },
  {
    id: 'q8',
    level: 'THPT',
    category: 'Vật lý Quỹ đạo',
    clues: [
      'Vận tốc vũ trụ cấp 2 (tốc độ thoát ly) phụ thuộc vào khối lượng M và bán kính R: v = √(2GM/R).',
      'Sao Mộc có khối lượng gấp 317,8 lần Trái Đất.',
    ],
    question: 'Hành tinh nào có tốc độ thoát ly (vận tốc vũ trụ cấp 2) lớn nhất trong 8 hành tinh?',
    options: [
      { id: 'earth', label: 'Trái Đất (11,19 km/s)' },
      { id: 'saturn', label: 'Sao Thổ (35,5 km/s)' },
      { id: 'jupiter', label: 'Sao Mộc (59,5 km/s)' },
      { id: 'neptune', label: 'Sao Hải Vương (23,5 km/s)' },
    ],
    correctId: 'jupiter',
    explanation:
      'Do có khối lượng lớn nhất trong 8 hành tinh, Sao Mộc đòi hỏi vận tốc tới 59,5 km/s (~214.000 km/h) để một vật thể thoát khỏi trường hấp dẫn của nó.',
    targetBodyId: 'jupiter',
  },
  {
    id: 'q9',
    level: 'THCS',
    category: 'Khám phá NASA',
    clues: [
      'Nằm giữa Sao Hỏa và Sao Mộc.',
      'Chứa hàng triệu thiên thể đá và kim loại còn sót lại từ thuở sơ khai Hệ Mặt Trời.',
    ],
    question: 'Vành đai Tiểu hành tinh (Asteroid Belt) phân tách 4 hành tinh đất đá bên trong với nhóm hành tinh nào?',
    options: [
      { id: 'a', label: 'Các sao chổi chu kỳ dài' },
      { id: 'b', label: 'Các hành tinh khí & băng khổng lồ vòng ngoài' },
      { id: 'c', label: 'Vành đai Kuiper' },
      { id: 'd', label: 'Đám mây Oort' },
    ],
    correctId: 'b',
    explanation:
      'Vành đai Tiểu hành tinh nằm trong khoảng 2,2 – 3,2 AU giữa Sao Hỏa và Sao Mộc, phân chia nhóm hành tinh đất đá vòng trong với 4 hành tinh khổng lồ vòng ngoài.',
    targetBodyId: 'jupiter',
  },
  {
    id: 'q10',
    level: 'THPT',
    category: 'Vật lý Quỹ đạo',
    clues: [
      'Một học sinh có khối lượng 50 kg trên Trái Đất (g ≈ 9,81 m/s²).',
      'Trọng lượng P = m · g.',
    ],
    question: 'Trên Sao Thủy (g = 3,70 m/s²), trọng lượng của học sinh 50 kg là bao nhiêu Newton?',
    options: [
      { id: 'a', label: '50 N' },
      { id: 'b', label: '185 N' },
      { id: 'c', label: '490,5 N' },
      { id: 'd', label: '1.239 N' },
    ],
    correctId: 'b',
    explanation:
      'Khối lượng (50 kg) không đổi dù ở đâu trong vũ trụ, nhưng trọng lượng P = m · g = 50 × 3,70 = 185 N (nhẹ hơn gần 2,65 lần so với 490,5 N trên Trái Đất).',
    targetBodyId: 'mercury',
  },
];

export interface GlossaryItem {
  termVi: string;
  termEn: string;
  category: 'Cơ học Quỹ đạo' | 'Cấu trúc Thiên thể' | 'Khí quyển & Vật lý';
  definitionVi: string;
}

export const ASTRONOMY_GLOSSARY: GlossaryItem[] = [
  {
    termVi: 'Đơn vị Thiên văn (AU)',
    termEn: 'Astronomical Unit',
    category: 'Cơ học Quỹ đạo',
    definitionVi:
      'Khoảng cách trung bình từ Trái Đất đến Mặt Trời, chính xác theo định nghĩa IAU là 149.597.870,7 km (~150 triệu km). Dùng để đo khoảng cách trong Hệ Mặt Trời.',
  },
  {
    termVi: 'Chuyển động nghịch hành',
    termEn: 'Retrograde Rotation',
    category: 'Cơ học Quỹ đạo',
    definitionVi:
      'Hiện tượng hành tinh tự quay quanh trục theo chiều ngược lại (cùng chiều kim đồng hồ khi nhìn từ cực Bắc), xảy ra ở Sao Kim và Sao Thiên Vương.',
  },
  {
    termVi: 'Độ nghiêng trục quay',
    termEn: 'Axial Tilt (Obliquity)',
    category: 'Cơ học Quỹ đạo',
    definitionVi:
      'Góc hợp bởi trục tự quay của hành tinh và đường vuông góc với mặt phẳng quỹ đạo. Độ nghiêng 23,44° của Trái Đất tạo ra các mùa trong năm.',
  },
  {
    termVi: 'Vận tốc thoát ly',
    termEn: 'Escape Velocity',
    category: 'Khí quyển & Vật lý',
    definitionVi:
      'Vận tốc tối thiểu v = √(2GM/R) mà một vật thể (như tên lửa) cần đạt được để thoát hẳn khỏi lực hấp dẫn của một thiên thể mà không cần thêm lực đẩy.',
  },
  {
    termVi: 'Hành tinh đất đá',
    termEn: 'Terrestrial Planet',
    category: 'Cấu trúc Thiên thể',
    definitionVi:
      'Nhóm 4 hành tinh vòng trong (Sao Thủy, Sao Kim, Trái Đất, Sao Hỏa) có kích thước nhỏ hơn, mật độ cao và bề mặt rắn cấu tạo từ đá silicat và kim loại.',
  },
  {
    termVi: 'Hành tinh khí & băng khổng lồ',
    termEn: 'Gas & Ice Giants',
    category: 'Cấu trúc Thiên thể',
    definitionVi:
      'Nhóm 4 hành tinh vòng ngoài: Sao Mộc & Sao Thổ (chủ yếu Hydro, Heli) và Sao Thiên Vương & Sao Hải Vương (chứa nhiều băng nước, amoniac, metan dưới áp suất cao).',
  },
  {
    termVi: 'Hiệu ứng nhà kính mất kiểm soát',
    termEn: 'Runaway Greenhouse Effect',
    category: 'Khí quyển & Vật lý',
    definitionVi:
      'Quá trình khí nhà kính (như CO₂) dày đặc giữ lại gần như toàn bộ bức xạ nhiệt từ bề mặt, đẩy nhiệt độ hành tinh tăng vọt như trên Sao Kim.',
  },
  {
    termVi: 'Vành đai Tiểu hành tinh',
    termEn: 'Main Asteroid Belt',
    category: 'Cấu trúc Thiên thể',
    definitionVi:
      'Vùng hình xuyến nằm giữa quỹ đạo Sao Hỏa và Sao Mộc (2,2–3,2 AU) tập trung hàng triệu tiểu hành tinh và hành tinh lùn Ceres.',
  },
];

export interface PortalModuleItem {
  id: string;
  titleVi: string;
  titleEn: string;
  gradeLevel: string;
  descriptionVi: string;
  status: 'active' | 'linked';
  targetView?: 'explore' | 'phenomena' | 'compare' | 'game' | 'portal';
}

export const PORTAL_MODULES: PortalModuleItem[] = [
  {
    id: 'solar-system',
    titleVi: 'Chuyên đề 01: Hệ Mặt Trời 3D',
    titleEn: 'Solar System 3D',
    gradeLevel: 'THCS & THPT · Đang hoạt động',
    descriptionVi:
      'Mô phỏng 3D chuyển động quỹ đạo thực, xếp hạng kích cỡ 8 hành tinh, thông số chuẩn NASA và máy tính trọng lượng tương tác.',
    status: 'active',
    targetView: 'explore',
  },
  {
    id: 'planet-compare',
    titleVi: 'Chuyên đề 02: Phòng Thí Nghiệm So Sánh',
    titleEn: 'Planetary Scale & Physics Lab',
    gradeLevel: 'Vật lý 10 & Khoa học Tự nhiên',
    descriptionVi:
      'Đối chiếu trực quan đường kính, gia tốc trọng trường g, tốc độ quỹ đạo và nhiệt độ giữa các hành tinh theo tỉ lệ Trái Đất = 1.',
    status: 'active',
    targetView: 'compare',
  },
  {
    id: 'mission-game',
    titleVi: 'Chuyên đề 03: Nhiệm Vụ Phi Hành Gia',
    titleEn: 'Cosmic Explorer Challenge',
    gradeLevel: 'Trò chơi Trắc nghiệm & Giải mã',
    descriptionVi:
      'Giải mã tín hiệu NASA, vận dụng định luật Kepler & công thức trọng lực để thăng hạng từ Tập sự lên Nhà Thiên văn học.',
    status: 'active',
    targetView: 'game',
  },
  {
    id: 'stars-galaxies',
    titleVi: 'Chuyên đề 04: Vòng Đời Ngôi Sao & Hố Đen',
    titleEn: 'Stellar Evolution & Deep Space',
    gradeLevel: 'Liên kết mở rộng · Vật lý THPT',
    descriptionVi:
      'Mở rộng kiến thức từ Mặt Trời (sao G2V) đến sao khổng lồ đỏ, siêu tân tinh, sao neutron và hố đen trong Dải Ngân Hà.',
    status: 'linked',
  },
  {
    id: 'missions-telescopes',
    titleVi: 'Chuyên đề 05: Kính Viễn Vọng & Sứ Mệnh Vũ Trụ',
    titleEn: 'James Webb, Voyager & Artemis',
    gradeLevel: 'Liên kết mở rộng · Khám phá Công nghệ',
    descriptionVi:
      'Theo dõi hành trình tàu Voyager ra ngoài nhật quyển, kính viễn vọng James Webb và chương trình thám hiểm Mặt Trăng Artemis.',
    status: 'linked',
  },
];

export interface FormationStage {
  step: string;
  eraLabel: string;
  titleVi: string;
  titleEn: string;
  mechanismVi: string;
  keyPhysicsVi: string;
  resultingTodayVi: string;
  accentColor: string;
  highlightBodyId: string;
}

export const SOLAR_SYSTEM_FORMATION_STAGES: FormationStage[] = [
  {
    step: '01',
    eraLabel: '~4,6 tỷ năm trước',
    titleVi: 'Sụp đổ Đám mây Tinh vân Mặt Trời',
    titleEn: 'Solar Nebula Collapse',
    mechanismVi:
      'Sóng xung kích từ một vụ nổ siêu tân tinh (Supernova) gần đó làm sụp đổ một đám mây khí Hydro, Heli và bụi vũ trụ khổng lồ. Do bảo toàn mô-men động lượng, đám mây vừa co cụm vừa quay nhanh dần và dẹt ra thành Đĩa Tiền Hành Tinh (Protoplanetary Disk).',
    keyPhysicsVi:
      'Bảo toàn mô-men động lượng (L = I·ω) biến chuyển động hỗn loạn thành mặt phẳng quay chung — giải thích vì sao cả 8 hành tinh hiện nay đều quay quanh Mặt Trời theo cùng một chiều và gần như cùng một mặt phẳng.',
    resultingTodayVi:
      '99,86% vật chất tập trung ở tâm nén nóng lên 15 triệu °C, kích hoạt phản ứng tổng hợp hạt nhân sinh ra Mặt Trời.',
    accentColor: '#F59E0B',
    highlightBodyId: 'sun',
  },
  {
    step: '02',
    eraLabel: '~4,56 tỷ năm trước',
    titleVi: 'Phân tầng Nhiệt độ & "Đường Tuyết"',
    titleEn: 'Condensation & The Frost Line',
    mechanismVi:
      'Gần Mặt Trời sơ khai, nhiệt độ quá cao khiến nước và khí dễ bay hơi không thể đóng băng — chỉ sắt, niken và silicat ngưng tụ thành bụi đá. Vượt qua Đường Tuyết (khoảng 2,7–3 AU giữa Sao Hỏa và Sao Mộc), hơi nước, amoniac và metan đóng băng kết tụ tạo thành các lõi băng–đá khổng lồ.',
    keyPhysicsVi:
      'Lõi hành tinh vòng ngoài nặng gấp 10–15 lần Trái Đất đủ lực hấp dẫn để giữ chặt khí Hydro & Heli nhẹ trước khi bị Mặt Trời thổi bay.',
    resultingTodayVi:
      'Tạo nên ranh giới rõ rệt của Hệ Mặt Trời hiện tại: 4 hành tinh đất đá nhỏ gọn bên trong và 4 hành tinh khí/băng khổng lồ ở vòng ngoài.',
    accentColor: '#38BDF8',
    highlightBodyId: 'jupiter',
  },
  {
    step: '03',
    eraLabel: '4,5 – 3,8 tỷ năm trước',
    titleVi: 'Kỷ nguyên Va chạm Khổng lồ & Mưa Thiên thạch',
    titleEn: 'Giant Impacts & Late Heavy Bombardment',
    mechanismVi:
      'Hàng trăm tiền hành tinh (protoplanets) va chạm dữ dội để sáp nhập thành các hành tinh hoàn chỉnh. Một thiên thể cỡ Sao Hỏa tên Theia đâm sượt vào Trái Đất sơ khai, tung vật chất ra quỹ đạo kết tụ thành Mặt Trăng.',
    keyPhysicsVi:
      'Va chạm lệch tâm truyền xung lượng góc lớn, làm biến đổi độ nghiêng trục tự quay (axial tilt) và tốc độ tự quay của nhiều hành tinh.',
    resultingTodayVi:
      'Trái Đất nghiêng 23,44° có 4 mùa & Mặt Trăng điều hòa thủy triều; Sao Thiên Vương bị đánh nghiêng 97,77°; Sao Kim quay ngược chiều; Mặt Trăng và Sao Thủy dày đặc hố va chạm.',
    accentColor: '#F97316',
    highlightBodyId: 'earth',
  },
  {
    step: '04',
    eraLabel: '3,8 tỷ năm trước → Hiện tại',
    titleVi: 'Gió Mặt Trời & Cộng hưởng Quỹ đạo',
    titleEn: 'Solar Wind & Orbital Clearing',
    mechanismVi:
      'Gió Mặt Trời mạnh mẽ thổi sạch lượng khí dư còn sót lại khỏi đĩa tiền hành tinh. Đồng thời, tương tác hấp dẫn giữa Sao Mộc và Sao Thổ ("Mô hình Nice") đẩy các mảnh vỡ còn lại vào Vành đai Tiểu hành tinh và Vành đai Kuiper.',
    keyPhysicsVi:
      'Cộng hưởng hấp dẫn (Orbital Resonance) dọn sạch quỹ đạo hành tinh, giữ cho 8 hành tinh có quỹ đạo ổn định hàng tỷ năm.',
    resultingTodayVi:
      'Định hình hệ hành tinh ổn định ngày nay, để lại Vành đai Tiểu hành tinh giữa Sao Hỏa – Sao Mộc và nguồn gốc cho các trận mưa sao băng ta quan sát mỗi năm.',
    accentColor: '#A855F7',
    highlightBodyId: 'saturn',
  },
];

export interface CosmicPhenomenon {
  id: string;
  titleVi: string;
  titleEn: string;
  categoryVi: string;
  mechanismVi: string;
  impactOnPlanetsVi: string;
  observableExampleVi: string;
  accentColor: string;
  relatedBodyId: string;
}

export const COSMIC_PHENOMENA: CosmicPhenomenon[] = [
  {
    id: 'meteors-impacts',
    titleVi: 'Sao băng, Thiên thạch & Va chạm Vũ trụ',
    titleEn: 'Meteors, Meteorites & Asteroid Impacts',
    categoryVi: 'Cơ học Thiên thể & Địa chất',
    mechanismVi:
      'Các mảnh đá – băng từ tiểu hành tinh hoặc sao chổi lao vào khí quyển hành tinh với vận tốc 11–72 km/s. Ma sát nén không khí phía trước khiến chúng nóng sáng hàng nghìn độ và bốc cháy thành vệt sao băng (Meteor). Mảnh chưa cháy hết rơi xuống đất gọi là thiên thạch (Meteorite).',
    impactOnPlanetsVi:
      'Trong thời kỳ đầu, mưa thiên thạch giàu băng và axit amin đã mang phần lớn nước đại dương và hợp chất hữu cơ tới Trái Đất, đồng thời tạo các hố va chạm khổng lồ làm biến đổi khí hậu (như sự kiện Chicxulub cách đây 66 triệu năm).',
    observableExampleVi:
      'Mưa sao băng Perseids (tháng 8) và Geminids (tháng 12) khi Trái Đất đi qua dải bụi sao chổi.',
    accentColor: '#38BDF8',
    relatedBodyId: 'mercury',
  },
  {
    id: 'solar-wind',
    titleVi: 'Gió Mặt Trời, Bão Từ & Từ quyển',
    titleEn: 'Solar Wind & Planetary Magnetospheres',
    categoryVi: 'Vật lý Plasma & Khí quyển',
    mechanismVi:
      'Mặt Trời liên tục phóng ra dòng hạt mang điện (proton, electron) gọi là Gió Mặt Trời với vận tốc 400–800 km/s. Các hành tinh có lõi kim loại lỏng quay nhanh sẽ tạo từ trường làm lá chắn bẻ lệch dòng hạt này.',
    impactOnPlanetsVi:
      'Nhờ từ trường mạnh, Trái Đất giữ được bầu khí quyển và nước lỏng (hạt bị bẻ về hai cực tạo Cực quang). Ngược lại, Sao Hỏa nguội lõi sớm và mất từ trường toàn cầu nên Gió Mặt Trời đã thổi bay hầu hết khí quyển, biến nó thành hành tinh khô lạnh ngày nay.',
    observableExampleVi:
      'Hiện tượng Cực quang (Aurora Borealis/Australis) rực sáng ở vùng cực Trái Đất, Sao Mộc và Sao Thổ.',
    accentColor: '#F59E0B',
    relatedBodyId: 'mars',
  },
  {
    id: 'tidal-heating',
    titleVi: 'Lực Thủy triều & Nung nóng Hấp dẫn',
    titleEn: 'Tidal Forces & Tidal Heating',
    categoryVi: 'Trường Hấp dẫn',
    mechanismVi:
      'Lực hấp dẫn giảm theo bình phương khoảng cách nên phía gần hành tinh mẹ bị hút mạnh hơn phía xa, kéo giãn và bóp nén cấu trúc bên trong thiên thể khi nó chuyển động trên quỹ đạo elip.',
    impactOnPlanetsVi:
      'Ở Trái Đất, lực kéo của Mặt Trăng tạo thủy triều đại dương và làm chậm tốc độ tự quay của Trái Đất thêm ~2 ms mỗi thế kỷ. Ở Sao Mộc, lực thủy triều cực mạnh nung nóng lõi mặt trăng Io gây núi lửa phun trào liên tục và giữ đại dương lỏng bên dưới lớp băng mặt trăng Europa.',
    observableExampleVi:
      'Hơn 400 núi lửa hoạt động trên vệ tinh Io và các mạch nước ngầm phun ra từ cực Nam vệ tinh Enceladus.',
    accentColor: '#FB923C',
    relatedBodyId: 'jupiter',
  },
  {
    id: 'greenhouse-evolution',
    titleVi: 'Tiến hóa Khí quyển & Hiệu ứng Nhà kính',
    titleEn: 'Atmospheric Evolution & Runaway Greenhouse',
    categoryVi: 'Nhiệt động lực học Hành tinh',
    mechanismVi:
      'Ánh sáng Mặt Trời đi xuyên qua khí quyển sưởi ấm bề mặt hành tinh, nhưng bức xạ hồng ngoại phát ngược ra lại bị các phân tử như CO₂, H₂O, CH₄ hấp thụ và giữ nhiệt.',
    impactOnPlanetsVi:
      'Trên Trái Đất, hiệu ứng nhà kính tự nhiên giữ nhiệt độ trung bình +15°C (nếu không có, Trái Đất sẽ đóng băng ở -18°C). Trên Sao Kim, lượng CO₂ 96,5% đã đẩy quá trình này vượt ngưỡng mất kiểm soát, làm bốc hơi toàn bộ đại dương cổ đại và đưa nhiệt độ lên +464°C.',
    observableExampleVi:
      'Bài học so sánh trực tiếp giữa Sao Kim (+464°C), Trái Đất (+15°C) và Sao Hỏa (-65°C).',
    accentColor: '#EAB308',
    relatedBodyId: 'venus',
  },
  {
    id: 'roche-rings',
    titleVi: 'Giới hạn Roche & Sự hình thành Vành đai',
    titleEn: 'Roche Limit & Planetary Ring Systems',
    categoryVi: 'Cơ học Thiên thể',
    mechanismVi:
      'Khi một vệ tinh băng hoặc sao chổi tiến vào quá gần hành tinh mẹ (vượt qua Giới hạn Roche), lực thủy triều của hành tinh lớn hơn lực tự hấp dẫn gắn kết vệ tinh, xé toạc nó thành hàng tỷ mảnh băng đá.',
    impactOnPlanetsVi:
      'Cơ chế này tạo nên hệ vành đai tráng lệ quanh Sao Thổ và các vành đai mảnh quanh Sao Mộc, Sao Thiên Vương, Sao Hải Vương. Các vệ tinh nhỏ như Mimas tạo cộng hưởng hấp dẫn xẻ ra khe trống Cassini sắc nét.',
    observableExampleVi:
      'Hệ vành đai Sao Thổ rộng 282.000 km nhưng chỉ dày khoảng 10–30 mét.',
    accentColor: '#FBBF24',
    relatedBodyId: 'saturn',
  },
];

export const PLANET_FORMATION_ORIGINS: Record<string, string> = {
  sun: 'Hình thành cách đây 4,6 tỷ năm từ sự sụp đổ hấp dẫn của trung tâm Đĩa Tinh vân Mặt Trời; áp suất nhiệt hạch cân bằng với lực hút hấp dẫn giúp Mặt Trời tỏa sáng ổn định suốt 10 tỷ năm.',
  mercury:
    'Bồi tụ từ vật chất giàu sắt gần Mặt Trời; một vụ va chạm khổng lồ thuở sơ khai có thể đã thổi bay phần lớn lớp vỏ đá ngoài, để lại lõi sắt chiếm tới ~85% bán kính.',
  venus:
    'Hình thành cùng khu vực đất đá với Trái Đất nhưng thiếu từ trường bảo vệ và chịu hiệu ứng nhà kính CO₂ mất kiểm soát; một va chạm lớn cổ đại đã làm Sao Kim tự quay ngược chiều.',
  earth:
    'Sau khi bồi tụ từ đá silicat, tiền hành tinh Theia đâm sượt vào Trái Đất tạo ra Mặt Trăng và độ nghiêng trục 23,44°. Mưa sao chổi và tiểu hành tinh góp phần mang nước đại dương tới bề mặt.',
  mars:
    'Bị hãm kích thước nhỏ do lực hấp dẫn của Sao Mộc hút bớt vật chất vùng lân cận; khi lõi nguội và từ trường tắt, gió Mặt Trời đã tước đi phần lớn khí quyển dày ấm áp thuở ban đầu.',
  jupiter:
    'Là hành tinh hình thành đầu tiên ngoài Đường Tuyết; lõi băng–đá nặng hút nhanh khí Hydro và Heli trong tinh vân, rồi dùng trọng lực khổng lồ định hình Vành đai Tiểu hành tinh.',
  saturn:
    'Hình thành ngay sau Sao Mộc từ lõi băng–đá ngoài Đường Tuyết; hệ vành đai sáng rực hiện tại trẻ hơn nhiều (khoảng 100–400 triệu năm), sinh ra từ một mặt trăng băng bị xé nát trong Giới hạn Roche.',
  uranus:
    'Hình thành từ băng nước, amoniac và metan ở vùng rìa lạnh; bị một thiên thể cỡ Trái Đất đâm mạnh thuở sơ khai làm trục quay nghiêng tới 97,77° như đang lăn ngang.',
  neptune:
    'Hình thành gần Sao Thiên Vương hơn hiện nay, sau đó bị lực tương tác hấp dẫn của các hành tinh khổng lồ đẩy dạt ra rìa 30 AU (Mô hình Nice) và bắt giữ mặt trăng Triton từ Vành đai Kuiper.',
};

export interface InteriorLayerSpec {
  nameVi: string;
  nameEn: string;
  radiusRatio: number; // outer boundary ratio from 0..1
  color: string;
  emissive?: string;
  tempLabel: string;
  compositionVi: string;
}

export const INTERIOR_LAYERS_BY_BODY: Record<string, InteriorLayerSpec[]> = {
  sun: [
    {
      nameVi: 'Lõi Nhiệt hạch',
      nameEn: 'Thermonuclear Core',
      radiusRatio: 0.25,
      color: '#ffffff',
      emissive: '#fef08a',
      tempLabel: '~15.000.000°C',
      compositionVi: 'Plasma Hydro & Heli nén cực đại; nơi diễn ra phản ứng tổng hợp hạt nhân.',
    },
    {
      nameVi: 'Vùng Bức xạ',
      nameEn: 'Radiative Zone',
      radiusRatio: 0.7,
      color: '#facc15',
      emissive: '#f59e0b',
      tempLabel: '7.000.000 – 2.000.000°C',
      compositionVi: 'Photon bức xạ di chuyển mất hàng trăm nghìn năm để thoát ra ngoài.',
    },
    {
      nameVi: 'Vùng Đối lưu',
      nameEn: 'Convective Zone',
      radiusRatio: 0.96,
      color: '#ea580c',
      emissive: '#c2410c',
      tempLabel: '2.000.000 – 5.800°C',
      compositionVi: 'Dòng đối lưu plasma nóng bốc lên – nguội chìm xuống tạo hạt quang cầu.',
    },
    {
      nameVi: 'Quang cầu',
      nameEn: 'Photosphere',
      radiusRatio: 1.0,
      color: '#f59e0b',
      emissive: '#d97706',
      tempLabel: '~5.500°C',
      compositionVi: 'Bề mặt phát sáng nhìn thấy từ Trái Đất, có vết đen và tai lửa.',
    },
  ],
  mercury: [
    {
      nameVi: 'Lõi trong Sắt rắn',
      nameEn: 'Solid Iron Inner Core',
      radiusRatio: 0.42,
      color: '#fde047',
      emissive: '#d97706',
      tempLabel: '~1.700°C',
      compositionVi: 'Tinh thể sắt–niken đặc chịu áp suất cao ở tâm.',
    },
    {
      nameVi: 'Lõi ngoài Sắt lỏng',
      nameEn: 'Molten Iron Outer Core',
      radiusRatio: 0.83,
      color: '#f97316',
      emissive: '#b45309',
      tempLabel: '~1.400°C',
      compositionVi: 'Chiếm tới ~83–85% bán kính Sao Thủy — tỷ lệ lõi lớn nhất trong các hành tinh.',
    },
    {
      nameVi: 'Lớp phủ Silicat mỏng',
      nameEn: 'Silicate Mantle',
      radiusRatio: 0.96,
      color: '#78716c',
      tempLabel: '400 – 900°C',
      compositionVi: 'Đá silicat giàu magie mỏng khoảng 400 km.',
    },
    {
      nameVi: 'Vỏ đá nhiều hố va chạm',
      nameEn: 'Cratered Crust',
      radiusRatio: 1.0,
      color: '#94a3b8',
      tempLabel: '-180°C đến +430°C',
      compositionVi: 'Vỏ bazan & anorthosit cổ đại dày 25–35 km.',
    },
  ],
  venus: [
    {
      nameVi: 'Lõi Sắt–Niken',
      nameEn: 'Iron–Nickel Core',
      radiusRatio: 0.52,
      color: '#fbbf24',
      emissive: '#d97706',
      tempLabel: '~4.900°C',
      compositionVi: 'Lõi kim loại lỏng hoặc bán lỏng nhưng thiếu đối lưu mạnh nên không sinh từ trường toàn cầu.',
    },
    {
      nameVi: 'Lớp phủ Đá nóng chảy',
      nameEn: 'Rocky Silicate Mantle',
      radiusRatio: 0.94,
      color: '#c2410c',
      emissive: '#7c2d12',
      tempLabel: '1.200 – 3.500°C',
      compositionVi: 'Đá silicat nóng đẩy nhiệt lên bề mặt qua các vùng núi lửa.',
    },
    {
      nameVi: 'Vỏ Bazan & Khí quyển CO₂',
      nameEn: 'Basaltic Crust & CO₂ Blanket',
      radiusRatio: 1.0,
      color: '#eab308',
      tempLabel: '~464°C',
      compositionVi: 'Vỏ núi lửa bazan bị bao phủ bởi khí quyển CO₂ 96,5% và mây axit sunfuric.',
    },
  ],
  earth: [
    {
      nameVi: 'Lõi trong Sắt–Niken rắn',
      nameEn: 'Solid Inner Core',
      radiusRatio: 0.2,
      color: '#fef08a',
      emissive: '#f59e0b',
      tempLabel: '~5.400°C',
      compositionVi: 'Hợp kim sắt–niken kết tinh do áp suất 3,6 triệu atm dù nóng ngang bề mặt Mặt Trời.',
    },
    {
      nameVi: 'Lõi ngoài Lỏng (Dynamo)',
      nameEn: 'Liquid Outer Core',
      radiusRatio: 0.55,
      color: '#f97316',
      emissive: '#c2410c',
      tempLabel: '4.000 – 5.000°C',
      compositionVi: 'Sắt–niken lỏng chuyển động đối lưu sinh ra từ trường bảo vệ Trái Đất.',
    },
    {
      nameVi: 'Lớp phủ (Manti)',
      nameEn: 'Silicate Mantle',
      radiusRatio: 0.96,
      color: '#b91c1c',
      emissive: '#7f1d1d',
      tempLabel: '1.000 – 3.700°C',
      compositionVi: 'Đá silicat dẻo đối lưu chậm, thúc đẩy kiến tạo mảng và núi lửa.',
    },
    {
      nameVi: 'Vỏ Trái Đất & Thủy quyển',
      nameEn: 'Crust & Hydrosphere',
      radiusRatio: 1.0,
      color: '#38bdf8',
      tempLabel: 'Trung bình +15°C',
      compositionVi: 'Vỏ lục địa granit & đại dương bazan (5–70 km) cùng đại dương nước lỏng.',
    },
  ],
  mars: [
    {
      nameVi: 'Lõi Sắt–Niken–Lưu huỳnh',
      nameEn: 'Iron–Sulfur Core',
      radiusRatio: 0.54,
      color: '#fb923c',
      emissive: '#b45309',
      tempLabel: '~2.000°C',
      compositionVi: 'Lõi lỏng giàu nguyên tố nhẹ (S, O); ngừng hoạt động dynamo từ ~4 tỷ năm trước.',
    },
    {
      nameVi: 'Lớp phủ Silicat',
      nameEn: 'Silicate Mantle',
      radiusRatio: 0.94,
      color: '#9a3412',
      tempLabel: '800 – 1.500°C',
      compositionVi: 'Đá silicat nguội dần, mảng kiến tạo bất động nên núi lửa Olympus Mons mọc khổng lồ.',
    },
    {
      nameVi: 'Vỏ Oxit Sắt & Chỏm băng',
      nameEn: 'Iron-Oxide Crust',
      radiusRatio: 1.0,
      color: '#ea580c',
      tempLabel: 'Trung bình -65°C',
      compositionVi: 'Vỏ dày ~50 km phủ bụi oxit sắt đỏ cam và băng CO₂/H₂O ở hai cực.',
    },
  ],
  jupiter: [
    {
      nameVi: 'Lõi Đá–Băng đặc',
      nameEn: 'Dense Rock–Ice Core',
      radiusRatio: 0.18,
      color: '#e2e8f0',
      emissive: '#94a3b8',
      tempLabel: '~24.000°C',
      compositionVi: 'Lõi vật chất nặng pha loãng nặng gấp ~12–20 lần Trái Đất dưới áp suất khổng lồ.',
    },
    {
      nameVi: 'Hydro Kim loại Lỏng',
      nameEn: 'Liquid Metallic Hydrogen',
      radiusRatio: 0.78,
      color: '#60a5fa',
      emissive: '#2563eb',
      tempLabel: '10.000 – 20.000°C',
      compositionVi: 'Hydro bị nén tới mức dẫn điện như kim loại lỏng, sinh từ trường mạnh nhất hệ.',
    },
    {
      nameVi: 'Hydro & Heli Phân tử',
      nameEn: 'Molecular Hydrogen Layer',
      radiusRatio: 0.95,
      color: '#fdba74',
      tempLabel: '100 – 5.000°C',
      compositionVi: 'Khí chuyển dần sang chất lỏng siêu tới hạn không có ranh giới bề mặt rắn.',
    },
    {
      nameVi: 'Tầng mây Amoniac & Bão',
      nameEn: 'Ammonia Cloud Deck',
      radiusRatio: 1.0,
      color: '#fb923c',
      tempLabel: '-145°C đến -110°C',
      compositionVi: 'Các dải mây amoniac, thủy sulfua amoni xoáy thành Vết Đỏ Lớn.',
    },
  ],
  saturn: [
    {
      nameVi: 'Lõi Đá–Kim loại–Băng',
      nameEn: 'Rock–Ice Core',
      radiusRatio: 0.22,
      color: '#cbd5e1',
      emissive: '#64748b',
      tempLabel: '~11.700°C',
      compositionVi: 'Lõi đá–băng nặng gấp ~15 lần Trái Đất.',
    },
    {
      nameVi: 'Hydro Kim loại Lỏng',
      nameEn: 'Metallic Hydrogen',
      radiusRatio: 0.62,
      color: '#93c5fd',
      emissive: '#3b82f6',
      tempLabel: '5.000 – 9.000°C',
      compositionVi: 'Lớp Hydro dẫn điện và mưa Heli chìm vào lõi.',
    },
    {
      nameVi: 'Hydro–Heli Phân tử',
      nameEn: 'Molecular H₂–He Envelope',
      radiusRatio: 0.94,
      color: '#fde68a',
      tempLabel: '-100°C đến 3.000°C',
      compositionVi: 'Vỏ khí nhẹ khiến mật độ trung bình Sao Thổ chỉ 0,687 g/cm³.',
    },
    {
      nameVi: 'Tầng mây Amoniac vàng nhạt',
      nameEn: 'Upper Cloud Bands',
      radiusRatio: 1.0,
      color: '#fbbf24',
      tempLabel: '~-140°C',
      compositionVi: 'Mây tinh thể amoniac và dòng xoáy lục giác ở cực Bắc.',
    },
  ],
  uranus: [
    {
      nameVi: 'Lõi Silicat–Sắt',
      nameEn: 'Silicate–Iron Core',
      radiusRatio: 0.22,
      color: '#94a3b8',
      emissive: '#475569',
      tempLabel: '~5.000°C',
      compositionVi: 'Lõi đá nhỏ gọn chiếm khoảng 0,55 lần khối lượng Trái Đất.',
    },
    {
      nameVi: 'Lớp phủ Băng nóng (H₂O-NH₃-CH₄)',
      nameEn: 'Hot Water–Ammonia–Methane Mantle',
      radiusRatio: 0.8,
      color: '#06b6d4',
      emissive: '#0891b2',
      tempLabel: '1.500 – 4.500°C',
      compositionVi: 'Chất lỏng siêu ion đặc nóng giàu nước, amoniac và metan — nơi có thể hình thành mưa kim cương.',
    },
    {
      nameVi: 'Khí quyển H₂–He–Metan',
      nameEn: 'Methane-Tinted Atmosphere',
      radiusRatio: 1.0,
      color: '#22d3ee',
      tempLabel: '-224°C đến -195°C',
      compositionVi: 'Khí metan (CH₄) hấp thụ ánh sáng đỏ tạo sắc xanh ngọc lam đặc trưng.',
    },
  ],
  neptune: [
    {
      nameVi: 'Lõi Đá–Kim loại',
      nameEn: 'Rocky–Metallic Core',
      radiusRatio: 0.24,
      color: '#cbd5e1',
      emissive: '#475569',
      tempLabel: '~5.400°C',
      compositionVi: 'Lõi silicat–sắt–niken nặng tương đương ~1,2 lần Trái Đất.',
    },
    {
      nameVi: 'Lớp phủ Băng Siêu ion',
      nameEn: 'Superionic Ice Mantle',
      radiusRatio: 0.82,
      color: '#2563eb',
      emissive: '#1d4ed8',
      tempLabel: '2.000 – 5.000°C',
      compositionVi: 'Nước, amoniac, metan nén áp suất cực đại tạo dòng dẫn điện sinh từ trường lệch tâm.',
    },
    {
      nameVi: 'Khí quyển Bão Siêu thanh',
      nameEn: 'Supersonic Methane Atmosphere',
      radiusRatio: 1.0,
      color: '#3b82f6',
      tempLabel: '~-200°C',
      compositionVi: 'Gió đạt tốc độ >2.100 km/h cuốn theo mây băng metan.',
    },
  ],
};

export interface SpaceMissionSpec {
  id: string;
  nameVi: string;
  agency: string;
  launchYear: string;
  targetBodyId: string;
  waypoints: string[]; // sequence of celestial body ids
  durationLabelVi: string;
  cruiseSpeedKms: number;
  distanceTravelledLabel: string;
  accentColor: string;
  objectiveVi: string;
  trajectoryNoteVi: string;
}

export const SPACE_MISSIONS: SpaceMissionSpec[] = [
  {
    id: 'perseverance',
    nameVi: 'Mars 2020 · Perseverance',
    agency: 'NASA / JPL',
    launchYear: '2020',
    targetBodyId: 'mars',
    waypoints: ['earth', 'mars'],
    durationLabelVi: '7 tháng (~203 ngày)',
    cruiseSpeedKms: 39.6,
    distanceTravelledLabel: '472 triệu km (Quỹ đạo Hohmann)',
    accentColor: '#F97316',
    objectiveVi: 'Đưa xe tự hành Perseverance & trực thăng Ingenuity hạ cánh xuống miệng hố Jezero tìm dấu vết sự sống cổ đại.',
    trajectoryNoteVi: 'Sử dụng quỹ đạo chuyển tiếp elip Hohmann tiết kiệm nhiên liệu nhất giữa Trái Đất (1 AU) và Sao Hỏa (1,52 AU).',
  },
  {
    id: 'parker',
    nameVi: 'Parker Solar Probe',
    agency: 'NASA',
    launchYear: '2018',
    targetBodyId: 'sun',
    waypoints: ['earth', 'venus', 'sun'],
    durationLabelVi: 'Nhiều vòng hỗ trợ hấp dẫn (2018–2025)',
    cruiseSpeedKms: 192.0,
    distanceTravelledLabel: 'Vật thể nhân tạo nhanh nhất lịch sử (~692.000 km/h)',
    accentColor: '#F59E0B',
    objectiveVi: 'Bay xuyên qua vành nhật hoa của Mặt Trời để đo trực tiếp gió Mặt Trời và từ trường plasma.',
    trajectoryNoteVi: 'Phải bay ngang qua Sao Kim tới 7 lần để hãm bớt động lượng góc quỹ đạo, giúp tàu rơi sát vào Mặt Trời.',
  },
  {
    id: 'messenger',
    nameVi: 'Sứ mệnh MESSENGER',
    agency: 'NASA',
    launchYear: '2004',
    targetBodyId: 'mercury',
    waypoints: ['earth', 'venus', 'mercury'],
    durationLabelVi: '6,5 năm hành trình phức tạp',
    cruiseSpeedKms: 48.0,
    distanceTravelledLabel: '7,9 tỷ km',
    accentColor: '#94A3B8',
    objectiveVi: 'Lập bản đồ địa hình toàn cầu đầu tiên của Sao Thủy và phát hiện băng nước ở các hố cực vĩnh viễn tối.',
    trajectoryNoteVi: 'Vì giếng hấp dẫn của Mặt Trời rất sâu, tàu phải mượn lực hấp dẫn qua Trái Đất, Sao Kim và Sao Thủy để giảm tốc.',
  },
  {
    id: 'juno',
    nameVi: 'Sứ mệnh Juno',
    agency: 'NASA / JPL',
    launchYear: '2011',
    targetBodyId: 'jupiter',
    waypoints: ['earth', 'mars', 'jupiter'],
    durationLabelVi: '5 năm (2011–2016)',
    cruiseSpeedKms: 57.9,
    distanceTravelledLabel: '2,8 tỷ km',
    accentColor: '#FB923C',
    objectiveVi: 'Khảo sát cấu trúc lõi sâu, từ trường và bầu khí quyển đầy bão tố của Sao Mộc qua các tấm pin Mặt Trời khổng lồ.',
    trajectoryNoteVi: 'Dùng quỹ đạo hỗ trợ hấp dẫn bay vòng qua Trái Đất để vươn tới vòng ngoài 5,2 AU.',
  },
  {
    id: 'cassini',
    nameVi: 'Cassini–Huygens',
    agency: 'NASA / ESA / ASI',
    launchYear: '1997',
    targetBodyId: 'saturn',
    waypoints: ['earth', 'venus', 'jupiter', 'saturn'],
    durationLabelVi: '7 năm bay · 13 năm khảo sát',
    cruiseSpeedKms: 44.0,
    distanceTravelledLabel: '3,5 tỷ km tới Sao Thổ',
    accentColor: '#FBBF24',
    objectiveVi: 'Thả tàu đổ bộ Huygens xuống mặt trăng Titan và khám phá mạch nước phun trên Enceladus.',
    trajectoryNoteVi: 'Thực hiện chuỗi hỗ trợ hấp dẫn VVEJGA (Sao Kim – Sao Kim – Trái Đất – Sao Mộc) để đạt vận tốc tới Sao Thổ.',
  },
  {
    id: 'voyager2',
    nameVi: 'Voyager 2 Grand Tour',
    agency: 'NASA / JPL',
    launchYear: '1977',
    targetBodyId: 'neptune',
    waypoints: ['earth', 'jupiter', 'saturn', 'uranus', 'neptune'],
    durationLabelVi: '12 năm (1977–1989 tới Sao Hải Vương)',
    cruiseSpeedKms: 15.4,
    distanceTravelledLabel: '> 20 tỷ km (Đã ra ngoài Nhật quyển)',
    accentColor: '#38BDF8',
    objectiveVi: 'Con tàu duy nhất trong lịch sử từng ghé thăm cả 4 hành tinh khổng lồ vòng ngoài.',
    trajectoryNoteVi: 'Tận dụng sự thẳng hàng hiếm có 176 năm một lần để dùng trọng lực mỗi hành tinh bắn tàu tới hành tinh tiếp theo.',
  },
];

export interface SurfaceSampleSpec {
  id: string;
  nameVi: string;
  typeVi: string;
  factVi: string;
  x: number;
  z: number;
}

export interface PlanetSurfaceProfile {
  bodyId: string;
  environmentType: 'solid-surface' | 'cloud-aerostat' | 'corona-shield';
  suitStatusVi: string;
  skyTopHex: string;
  skyHorizonHex: string;
  fogHex: string;
  fogDensity: number;
  groundPrimaryHex: string;
  groundSecondaryHex: string;
  terrainRoughness: number;
  craterDensity: number;
  sunVisualSize: number;
  atmosphericParticleHex: string | null;
  samples: SurfaceSampleSpec[];
}

export const SURFACE_EVA_PROFILES: Record<string, PlanetSurfaceProfile> = {
  sun: {
    bodyId: 'sun',
    environmentType: 'corona-shield',
    suitStatusVi: 'Đài quan sát Nhật hoa · Khiên gốm carbon chịu nhiệt 1.400°C',
    skyTopHex: '#180802',
    skyHorizonHex: '#7c2d12',
    fogHex: '#431407',
    fogDensity: 0.012,
    groundPrimaryHex: '#334155',
    groundSecondaryHex: '#f59e0b',
    terrainRoughness: 0.35,
    craterDensity: 0,
    sunVisualSize: 28,
    atmosphericParticleHex: '#fbbf24',
    samples: [
      {
        id: 'sun-1',
        nameVi: 'Cảm biến Từ thông Quang cầu',
        typeVi: 'Đo lường Plasma',
        factVi: 'Đo mật độ từ trường mạnh gấp hàng nghìn lần Trái Đất tại các vòng tai lửa Mặt Trời.',
        x: 16,
        z: -20,
      },
      {
        id: 'sun-2',
        nameVi: 'Bộ thu Hạt Gió Mặt Trời',
        typeVi: 'Vật lý Hạt',
        factVi: 'Thu giữ proton & hạt alpha phóng ra với vận tốc hơn 500 km/s từ vành nhật hoa.',
        x: -22,
        z: -14,
      },
      {
        id: 'sun-3',
        nameVi: 'Quang phổ kế Hạt đối lưu',
        typeVi: 'Quang học Thiên văn',
        factVi: 'Mỗi hạt đối lưu trên bề mặt Mặt Trời rộng khoảng 1.000 km và chỉ tồn tại ~10 phút.',
        x: 6,
        z: 24,
      },
    ],
  },
  mercury: {
    bodyId: 'mercury',
    environmentType: 'solid-surface',
    suitStatusVi: 'Bề mặt chân không · Bộ đồ phản xạ bức xạ Mặt Trời cường độ cao',
    skyTopHex: '#02040a',
    skyHorizonHex: '#080c17',
    fogHex: '#04060d',
    fogDensity: 0.004,
    groundPrimaryHex: '#64748b',
    groundSecondaryHex: '#475569',
    terrainRoughness: 2.2,
    craterDensity: 1.0,
    sunVisualSize: 13.5,
    atmosphericParticleHex: null,
    samples: [
      {
        id: 'merc-1',
        nameVi: 'Mẫu đá Bazan Caloris',
        typeVi: 'Địa chất Bề mặt',
        factVi: 'Bồn địa Caloris rộng 1.550 km là một trong những hố va chạm thiên thạch lớn nhất Hệ Mặt Trời.',
        x: 18,
        z: -16,
      },
      {
        id: 'merc-2',
        nameVi: 'Tinh thể Băng vùng Cực tối',
        typeVi: 'Băng nước Cổ đại',
        factVi: 'Dù ban ngày nóng +430°C, đáy hố va chạm sâu ở cực Sao Thủy luôn chìm trong bóng tối -180°C nên giữ được băng.',
        x: -20,
        z: -18,
      },
      {
        id: 'merc-3',
        nameVi: 'Mảnh thiên thạch Giàu Sắt',
        typeVi: 'Khoáng vật học',
        factVi: 'Trọng lực 3,7 m/s² giúp phi hành gia có thể bật nhảy cao gấp 2,6 lần so với trên Trái Đất.',
        x: 10,
        z: 22,
      },
    ],
  },
  venus: {
    bodyId: 'venus',
    environmentType: 'solid-surface',
    suitStatusVi: 'Vỏ giáp áp suất 92 atm · Chịu nhiệt 464°C dưới mây axit sunfuric',
    skyTopHex: '#451a03',
    skyHorizonHex: '#b45309',
    fogHex: '#92400e',
    fogDensity: 0.022,
    groundPrimaryHex: '#78350f',
    groundSecondaryHex: '#a16207',
    terrainRoughness: 2.4,
    craterDensity: 0.35,
    sunVisualSize: 8.5,
    atmosphericParticleHex: '#fde047',
    samples: [
      {
        id: 'ven-1',
        nameVi: 'Đá Bazan Núi lửa Maxwell',
        typeVi: 'Địa chất Núi lửa',
        factVi: 'Hơn 80% bề mặt Sao Kim được bao phủ bởi các đồng bằng dung nham núi lửa bazan rộng lớn.',
        x: 17,
        z: -19,
      },
      {
        id: 'ven-2',
        nameVi: 'Cảm biến Hiệu ứng Nhà kính CO₂',
        typeVi: 'Khí quyển học',
        factVi: 'Áp suất khí quyển dày đặc tới mức đứng trên bề mặt Sao Kim tương đương lặn sâu 900 m dưới biển.',
        x: -21,
        z: -15,
      },
      {
        id: 'ven-3',
        nameVi: 'Mẫu Khoáng vật Lưu huỳnh',
        typeVi: 'Hóa học Hành tinh',
        factVi: 'Các đám mây trên Sao Kim chứa axit sunfuric dày đặc phản chiếu 76% ánh sáng Mặt Trời.',
        x: -8,
        z: 24,
      },
    ],
  },
  earth: {
    bodyId: 'earth',
    environmentType: 'solid-surface',
    suitStatusVi: 'Điều kiện chuẩn 1 atm · Trọng lực g = 9,81 m/s² · Có Oxy thở tự nhiên',
    skyTopHex: '#0c4a6e',
    skyHorizonHex: '#38bdf8',
    fogHex: '#1e40af',
    fogDensity: 0.008,
    groundPrimaryHex: '#334155',
    groundSecondaryHex: '#1e3a2f',
    terrainRoughness: 2.1,
    craterDensity: 0.1,
    sunVisualSize: 5.5,
    atmosphericParticleHex: '#e0f2fe',
    samples: [
      {
        id: 'earth-1',
        nameVi: 'Trạm Đo Thủy triều & Mặt Trăng',
        typeVi: 'Thiên văn Thực địa',
        factVi: 'Lực hấp dẫn của Mặt Trăng tạo thủy triều đại dương và giúp ổn định độ nghiêng trục 23,44° của Trái Đất.',
        x: 18,
        z: -15,
      },
      {
        id: 'earth-2',
        nameVi: 'Cảm biến Tầng Ozone & Từ quyển',
        typeVi: 'Bảo vệ Sinh quyển',
        factVi: 'Từ trường do lõi ngoài lỏng sinh ra giúp ngăn gió Mặt Trời thổi bay bầu khí quyển giàu Nitơ – Oxy.',
        x: -18,
        z: -20,
      },
      {
        id: 'earth-3',
        nameVi: 'Mẫu Đá Kiến tạo Mảng',
        typeVi: 'Địa chất học',
        factVi: 'Trái Đất là hành tinh duy nhất được biết có kiến tạo mảng đang hoạt động mạnh, tái tạo chu trình cacbon.',
        x: 9,
        z: 23,
      },
    ],
  },
  mars: {
    bodyId: 'mars',
    environmentType: 'solid-surface',
    suitStatusVi: 'Bộ đồ EVA Sao Hỏa · Trọng lực 0,38g · Miệng hố cổ Jezero',
    skyTopHex: '#2c120b',
    skyHorizonHex: '#c2653b',
    fogHex: '#8c4427',
    fogDensity: 0.015,
    groundPrimaryHex: '#9a3412',
    groundSecondaryHex: '#7c2d12',
    terrainRoughness: 2.5,
    craterDensity: 0.75,
    sunVisualSize: 3.8,
    atmosphericParticleHex: '#fdba74',
    samples: [
      {
        id: 'mars-1',
        nameVi: 'Trầm tích Sông cổ Jezero',
        typeVi: 'Dấu vết Nước cổ',
        factVi: 'Cách đây 3,5 tỷ năm, miệng hố Jezero từng là một hồ nước lỏng có sông chảy vào mang theo phù sa đất sét.',
        x: 19,
        z: -17,
      },
      {
        id: 'mars-2',
        nameVi: 'Đá Bazan Oxit Sắt',
        typeVi: 'Địa chất Hành tinh Đỏ',
        factVi: 'Lớp bụi mịn giàu sắt(III) oxit phủ khắp bề mặt tạo nên sắc đỏ cam đặc trưng của Sao Hỏa.',
        x: -22,
        z: -14,
      },
      {
        id: 'mars-3',
        nameVi: 'Trạm Thử nghiệm Bay Ingenuity',
        typeVi: 'Khí động học mỏng',
        factVi: 'Vì khí quyển Sao Hỏa chỉ đặc bằng 1% Trái Đất, cánh quạt trực thăng Ingenuity phải quay tới 2.500 vòng/phút.',
        x: 5,
        z: 25,
      },
    ],
  },
  jupiter: {
    bodyId: 'jupiter',
    environmentType: 'cloud-aerostat',
    suitStatusVi: 'Trạm Khí cầu Tầng mây trên · Chú ý: Trọng lực 2,53g cực nặng!',
    skyTopHex: '#271408',
    skyHorizonHex: '#c27849',
    fogHex: '#7c4223',
    fogDensity: 0.016,
    groundPrimaryHex: '#b45309',
    groundSecondaryHex: '#f59e0b',
    terrainRoughness: 0.9,
    craterDensity: 0,
    sunVisualSize: 1.8,
    atmosphericParticleHex: '#fed7aa',
    samples: [
      {
        id: 'jup-1',
        nameVi: 'Phao Đo Gió Vết Đỏ Lớn',
        typeVi: 'Khí tượng Khổng lồ',
        factVi: 'Sao Mộc không có bề mặt rắn để đứng; càng xuống sâu, khí Hydro bị nén dần thành chất lỏng và Hydro kim loại.',
        x: 17,
        z: -18,
      },
      {
        id: 'jup-2',
        nameVi: 'Máy đo Từ trường & Bức xạ',
        typeVi: 'Từ quyển Cực mạnh',
        factVi: 'Vành đai bức xạ quanh Sao Mộc mạnh gấp hàng nghìn lần Trái Đất do lõi Hydro kim loại lỏng tạo ra.',
        x: -19,
        z: -16,
      },
      {
        id: 'jup-3',
        nameVi: 'Kính ngắm Vệ tinh Europa',
        typeVi: 'Sinh học Vũ trụ',
        factVi: 'Từ tầng mây Sao Mộc có thể quan sát bộ 4 mặt trăng Galile: Io, Europa, Ganymede và Callisto.',
        x: 11,
        z: 21,
      },
    ],
  },
  saturn: {
    bodyId: 'saturn',
    environmentType: 'cloud-aerostat',
    suitStatusVi: 'Trạm nổi Tầng mây Amoniac · Ngắm Hệ Vành đai Băng ngang bầu trời',
    skyTopHex: '#0b1020',
    skyHorizonHex: '#a18042',
    fogHex: '#574623',
    fogDensity: 0.011,
    groundPrimaryHex: '#ca8a04',
    groundSecondaryHex: '#fde047',
    terrainRoughness: 0.85,
    craterDensity: 0,
    sunVisualSize: 1.4,
    atmosphericParticleHex: '#fef08a',
    samples: [
      {
        id: 'sat-1',
        nameVi: 'Cảm biến Hạt Băng Vành đai',
        typeVi: 'Cấu trúc Vành đai',
        factVi: 'Vành đai Sao Thổ gồm 99% tinh thể băng nước tinh khiết kích cỡ từ hạt bụi tới khối băng lớn bằng ngôi nhà.',
        x: 18,
        z: -17,
      },
      {
        id: 'sat-2',
        nameVi: 'Phổ kế Dòng xoáy Lục giác',
        typeVi: 'Động lực Chất lưu',
        factVi: 'Ở cực Bắc Sao Thổ tồn tại dòng khí quyển hình lục giác đều rộng gần 30.000 km quay đều đặn suốt nhiều thập kỷ.',
        x: -20,
        z: -15,
      },
      {
        id: 'sat-3',
        nameVi: 'Anten Liên lạc Titan – Enceladus',
        typeVi: 'Vệ tinh Nước & Metan',
        factVi: 'Mặt trăng Enceladus phun các cột hơi nước từ đại dương ngầm bổ sung băng mới cho vành đai E của Sao Thổ.',
        x: -6,
        z: 23,
      },
    ],
  },
  uranus: {
    bodyId: 'uranus',
    environmentType: 'cloud-aerostat',
    suitStatusVi: 'Trạm Nổi Băng Khổng lồ · Nhiệt độ -215°C · Trục nghiêng 97,8°',
    skyTopHex: '#061a24',
    skyHorizonHex: '#0e7490',
    fogHex: '#155e75',
    fogDensity: 0.014,
    groundPrimaryHex: '#0891b2',
    groundSecondaryHex: '#67e8f9',
    terrainRoughness: 0.8,
    craterDensity: 0,
    sunVisualSize: 1.0,
    atmosphericParticleHex: '#a5f3fc',
    samples: [
      {
        id: 'ura-1',
        nameVi: 'Phao Đo Khí Metan & Băng',
        typeVi: 'Quang phổ Xanh Ngọc',
        factVi: 'Lớp mây metan mỏng trên đỉnh tầng đối lưu hấp thụ ánh sáng đỏ, phản xạ ánh sáng xanh lam – ngọc lam dịu mắt.',
        x: 17,
        z: -16,
      },
      {
        id: 'ura-2',
        nameVi: 'Con quay Hồi chuyển Độ nghiêng',
        typeVi: 'Cơ học Quỹ đạo',
        factVi: 'Do bị va chạm cổ đại, trục Sao Thiên Vương nghiêng 97,77° khiến Mặt Trời đứng chiếu gần như thẳng góc vào cực suốt 42 năm.',
        x: -18,
        z: -17,
      },
      {
        id: 'ura-3',
        nameVi: 'Cảm biến Áp suất Mưa Kim cương',
        typeVi: 'Vật lý Áp suất Cao',
        factVi: 'Sâu hàng nghìn km bên dưới tầng mây, áp suất cực cao tách nguyên tử Carbon từ Metan kết tinh thành kim cương rơi xuống lõi.',
        x: 8,
        z: 22,
      },
    ],
  },
  neptune: {
    bodyId: 'neptune',
    environmentType: 'cloud-aerostat',
    suitStatusVi: 'Trạm Khí cầu Rìa Hệ (30 AU) · Cảnh báo Gió Siêu thanh 2.100 km/h',
    skyTopHex: '#050b1c',
    skyHorizonHex: '#1d4ed8',
    fogHex: '#1e3a8a',
    fogDensity: 0.014,
    groundPrimaryHex: '#1e40af',
    groundSecondaryHex: '#60a5fa',
    terrainRoughness: 1.0,
    craterDensity: 0,
    sunVisualSize: 0.8,
    atmosphericParticleHex: '#93c5fd',
    samples: [
      {
        id: 'nep-1',
        nameVi: 'Phong kế Gió Siêu thanh',
        typeVi: 'Khí tượng Cực đoan',
        factVi: 'Gió trên Sao Hải Vương nhanh gấp 1,7 lần vận tốc âm thanh trên Trái Đất dù nhận ánh nắng yếu hơn 900 lần.',
        x: 18,
        z: -18,
      },
      {
        id: 'nep-2',
        nameVi: 'Cảm biến Nhiệt Lõi Nội sinh',
        typeVi: 'Nhiệt động học',
        factVi: 'Sao Hải Vương tự phát ra lượng nhiệt gấp 2,6 lần năng lượng nó nhận được từ Mặt Trời, tạo nên các siêu bão.',
        x: -20,
        z: -15,
      },
      {
        id: 'nep-3',
        nameVi: 'Kính ngắm Mặt trăng Triton',
        typeVi: 'Vành đai Kuiper',
        factVi: 'Vệ tinh Triton quay ngược chiều tự quay của Sao Hải Vương và có các mạch phun khí Nitơ lạnh -235°C.',
        x: 4,
        z: 24,
      },
    ],
  },
};


