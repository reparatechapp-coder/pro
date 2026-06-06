import type { RepairTemplate, AccessoryPreset, BrandOption, StatusStep } from '../types/order';

export const STATUS_STEPS: StatusStep[] = [
  { id: 'recibido', label: 'RECIBIDO', description: 'Equipo recibido en mostrador', color: 'green' },
  { id: 'diagnostico', label: 'DIAGNÓSTICO', description: 'Evaluación técnica del equipo', color: 'blue' },
  { id: 'esperando_repuesto', label: 'ESPERANDO REPUESTO', description: 'Pieza en camino o pedida', color: 'yellow' },
  { id: 'reparacion', label: 'REPARACIÓN', description: 'En proceso de reparación', color: 'blue' },
  { id: 'listo', label: 'LISTO', description: 'Reparación finalizada', color: 'purple' },
  { id: 'entregado', label: 'ENTREGADO', description: 'Equipo entregado al cliente', color: 'orange' },
];

export const REPAIR_TEMPLATES: RepairTemplate[] = [
  { id: 'software', label: 'Actualización / reinstalación de software', icon: '☁️', repairWork: 'Actualización de software y optimización del sistema', declaredFault: 'Lentitud o fallos de software', budget: 80000 },
  { id: 'audio', label: 'Reparación de audio / micrófono', icon: '🎤', repairWork: 'Diagnóstico y reparación de módulo de audio', budget: 95000 },
  { id: 'bateria', label: 'Cambio de batería', icon: '🔋', repairWork: 'Reemplazo de batería original o compatible', declaredFault: 'Batería no carga o se descarga rápido', budget: 120000 },
  { id: 'pantalla', label: 'Cambio de pantalla', icon: '📱', repairWork: 'Reemplazo de display táctil', declaredFault: 'Pantalla rota o sin imagen', budget: 180000 },
  { id: 'carga', label: 'Problemas de carga', icon: '🔌', repairWork: 'Reparación o cambio de puerto de carga', declaredFault: 'No carga o carga intermitente', budget: 90000 },
  { id: 'botones', label: 'Botones de encendido / volumen', icon: '🔘', repairWork: 'Reparación de botones físicos', budget: 75000 },
  { id: 'frp', label: 'Cuenta Google / FRP', icon: '🔐', repairWork: 'Bypass FRP o recuperación de cuenta', budget: 60000 },
  { id: 'desbloqueo', label: 'Desbloqueo / patrón / PIN', icon: '🔓', repairWork: 'Desbloqueo de seguridad del dispositivo', budget: 50000 },
  { id: 'limpieza', label: 'Limpieza y optimización del sistema', icon: '✨', repairWork: 'Limpieza interna y optimización', budget: 45000 },
  { id: 'backup', label: 'Respaldo y restauración', icon: '💾', repairWork: 'Backup de datos y restauración', budget: 55000 },
  { id: 'diagnostico', label: 'Diagnóstico general', icon: '🔍', repairWork: 'Diagnóstico completo del equipo', declaredFault: 'Falla por determinar', budget: 35000 },
];

export const ACCESSORY_PRESETS: AccessoryPreset[] = [
  { id: 'ninguno', label: 'Sin accesorios', icon: '🚫' },
  { id: 'solo-celular', label: 'Solo celular', icon: '📱' },
  { id: 'funda', label: 'Celular + funda protectora', icon: '📦' },
  { id: 'cargador', label: 'Celular + cargador', icon: '🔌' },
  { id: 'cable', label: 'Celular + cable USB', icon: '🔗' },
  { id: 'cargador-cable', label: 'Celular + cargador y cable', icon: '⚡' },
  { id: 'audifonos', label: 'Celular + audífonos', icon: '🎧' },
  { id: 'bateria-extra', label: 'Celular + batería extra', icon: '🔋' },
  { id: 'kit-completo', label: 'Kit completo (cargador + cable + funda)', icon: '🎁' },
  { id: 'caja', label: 'Caja original', icon: '📦' },
  { id: 'premium', label: 'Kit accesorios premium', icon: '⭐' },
];

export const BRAND_OPTIONS: BrandOption[] = [
  { id: 'samsung', label: 'Samsung', emoji: '📱' },
  { id: 'apple', label: 'Apple', emoji: '🍎' },
  { id: 'xiaomi', label: 'Xiaomi', emoji: '📱' },
  { id: 'motorola', label: 'Motorola', emoji: '📲' },
  { id: 'huawei', label: 'Huawei', emoji: '📱' },
  { id: 'oppo', label: 'Oppo', emoji: '📱' },
  { id: 'realme', label: 'Realme', emoji: '📱' },
  { id: 'vivo', label: 'Vivo', emoji: '📱' },
  { id: 'honor', label: 'Honor', emoji: '📱' },
  { id: 'redmi', label: 'Redmi', emoji: '📱' },
  { id: 'poco', label: 'POCO', emoji: '📱' },
  { id: 'google', label: 'Google Pixel', emoji: '📱' },
  { id: 'oneplus', label: 'OnePlus', emoji: '📱' },
  { id: 'tecno', label: 'Tecno', emoji: '📱' },
  { id: 'infinix', label: 'Infinix', emoji: '📱' },
  { id: 'zte', label: 'ZTE', emoji: '📱' },
  { id: 'lenovo', label: 'Lenovo', emoji: '💻' },
  { id: 'hp', label: 'HP', emoji: '💻' },
  { id: 'dell', label: 'Dell', emoji: '💻' },
  { id: 'asus', label: 'Asus', emoji: '💻' },
  { id: 'acer', label: 'Acer', emoji: '💻' },
  { id: 'msi', label: 'MSI', emoji: '💻' },
  { id: 'lg', label: 'LG', emoji: '📺' },
  { id: 'nokia', label: 'Nokia', emoji: '📱' },
  { id: 'sony', label: 'Sony', emoji: '📷' },
  { id: 'canon', label: 'Canon', emoji: '📷' },
  { id: 'nikon', label: 'Nikon', emoji: '📷' },
  { id: 'fujifilm', label: 'Fujifilm', emoji: '📷' },
  { id: 'panasonic', label: 'Panasonic', emoji: '📷' },
  { id: 'gopro', label: 'GoPro', emoji: '🎥' },
  { id: 'tcl', label: 'TCL', emoji: '📺' },
  { id: 'hisense', label: 'Hisense', emoji: '📺' },
  { id: 'philips', label: 'Philips', emoji: '📺' },
  { id: 'kalley', label: 'Kalley', emoji: '📺' },
  { id: 'nintendo', label: 'Nintendo', emoji: '🎮' },
  { id: 'microsoft', label: 'Xbox', emoji: '🎮' },
  { id: 'jbl', label: 'JBL', emoji: '🔊' },
  { id: 'bose', label: 'Bose', emoji: '🔊' },
  { id: 'otras', label: 'Otras marcas', emoji: '⋯' },
];

/** Fallas frecuentes — un clic en recepción */
export interface CommonFault {
  id: string;
  label: string;
  declaredFault: string;
  repairWork: string;
}

export const COMMON_FAULTS: CommonFault[] = [
  { id: 'no-carga', label: 'No carga', declaredFault: 'No carga / no reconoce cargador', repairWork: 'Revisión puerto y módulo de carga' },
  { id: 'pantalla', label: 'Pantalla rota', declaredFault: 'Pantalla rota o sin imagen', repairWork: 'Cambio de pantalla / display' },
  { id: 'bateria', label: 'Cambio batería', declaredFault: 'Batería hinchada o no retiene carga', repairWork: 'Cambio de batería' },
  { id: 'no-enciende', label: 'No enciende', declaredFault: 'No enciende', repairWork: 'Diagnóstico de placa y alimentación' },
  { id: 'liquido', label: 'Daño líquido', declaredFault: 'Daño por líquido', repairWork: 'Limpieza ultrasónica y diagnóstico' },
  { id: 'software', label: 'Problema software', declaredFault: 'Problema de software / bloqueo', repairWork: 'Flasheo, reset o reinstalación' },
  { id: 'puerto', label: 'Puerto carga', declaredFault: 'Puerto de carga dañado', repairWork: 'Cambio de puerto de carga' },
  { id: 'camara', label: 'Cámara', declaredFault: 'Cámara no funciona o borrosa', repairWork: 'Cambio de módulo de cámara' },
  { id: 'microfono', label: 'Micrófono / audio', declaredFault: 'Sin audio o micrófono falla', repairWork: 'Revisión audio y micrófono' },
  { id: 'wifi', label: 'WiFi / señal', declaredFault: 'No conecta WiFi o mala señal', repairWork: 'Diagnóstico antena y módulo red' },
];

// Catálogo de modelos ~2021–2026 (los más comunes en taller LATAM).
export const DEVICE_MODELS: Record<string, string[]> = {
  samsung: [
    'Galaxy S25 Ultra', 'Galaxy S25+', 'Galaxy S25', 'Galaxy S24 Ultra', 'Galaxy S24+', 'Galaxy S24', 'Galaxy S24 FE',
    'Galaxy S23 Ultra', 'Galaxy S23+', 'Galaxy S23', 'Galaxy S23 FE', 'Galaxy S22 Ultra', 'Galaxy S22+', 'Galaxy S22',
    'Galaxy S21 Ultra', 'Galaxy S21+', 'Galaxy S21', 'Galaxy S21 FE',
    'Galaxy Z Fold6', 'Galaxy Z Fold5', 'Galaxy Z Fold4', 'Galaxy Z Fold3', 'Galaxy Z Flip6', 'Galaxy Z Flip5', 'Galaxy Z Flip4', 'Galaxy Z Flip3',
    'Galaxy Note 20 Ultra', 'Galaxy Note 20',
    'Galaxy A55', 'Galaxy A54', 'Galaxy A53', 'Galaxy A52', 'Galaxy A35', 'Galaxy A34', 'Galaxy A33', 'Galaxy A32',
    'Galaxy A25', 'Galaxy A24', 'Galaxy A23', 'Galaxy A15', 'Galaxy A14', 'Galaxy A13', 'Galaxy A12', 'Galaxy A05s', 'Galaxy A04',
    'Galaxy A73', 'Galaxy A72', 'Galaxy M54', 'Galaxy M34', 'Galaxy M23', 'Galaxy M13',
    'Galaxy Tab S9', 'Galaxy Tab S8', 'Galaxy Tab S7', 'Galaxy Tab A9', 'Galaxy Tab A8',
  ],
  apple: [
    'iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 16 Plus', 'iPhone 16',
    'iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15 Plus', 'iPhone 15',
    'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14 Plus', 'iPhone 14',
    'iPhone 13 Pro Max', 'iPhone 13 Pro', 'iPhone 13', 'iPhone 13 mini',
    'iPhone 12 Pro Max', 'iPhone 12 Pro', 'iPhone 12', 'iPhone 12 mini',
    'iPhone 11 Pro Max', 'iPhone 11 Pro', 'iPhone 11', 'iPhone SE (2022)', 'iPhone SE (2020)', 'iPhone XR',
    'iPad Pro 12.9"', 'iPad Pro 11"', 'iPad Air (M2)', 'iPad Air (5ª gen)', 'iPad (10ª gen)', 'iPad (9ª gen)', 'iPad mini (6ª gen)',
    'MacBook Air M3', 'MacBook Air M2', 'MacBook Air M1', 'MacBook Pro 14"', 'MacBook Pro 16"', 'MacBook Pro 13"',
    'Apple Watch Series 9', 'Apple Watch SE',
  ],
  xiaomi: [
    'Xiaomi 14 Ultra', 'Xiaomi 14', 'Xiaomi 13 Pro', 'Xiaomi 13', 'Xiaomi 12', 'Xiaomi 11',
    'Redmi Note 13 Pro+', 'Redmi Note 13 Pro', 'Redmi Note 13', 'Redmi Note 12 Pro', 'Redmi Note 12',
    'Redmi Note 11 Pro', 'Redmi Note 11', 'Redmi Note 10 Pro', 'Redmi Note 10',
    'Redmi 13C', 'Redmi 12', 'Redmi 10', 'Redmi A3', 'Redmi A2',
    'Poco X6 Pro', 'Poco X6', 'Poco X5', 'Poco X4', 'Poco X3', 'Poco F6', 'Poco F5', 'Poco F4', 'Poco F3', 'Poco M6', 'Poco M5', 'Poco M4', 'Poco C65',
  ],
  redmi: [
    'Redmi Note 13 Pro+', 'Redmi Note 13 Pro', 'Redmi Note 13', 'Redmi Note 12 Pro', 'Redmi Note 12',
    'Redmi Note 11 Pro', 'Redmi Note 11', 'Redmi Note 10 Pro', 'Redmi Note 10',
    'Redmi 13C', 'Redmi 12C', 'Redmi 12', 'Redmi 10', 'Redmi A3', 'Redmi A2', 'Redmi A1',
  ],
  poco: [
    'Poco X6 Pro', 'Poco X6', 'Poco X5 Pro', 'Poco X5', 'Poco X4 Pro', 'Poco X3 Pro',
    'Poco F6', 'Poco F5', 'Poco F4', 'Poco F3', 'Poco M6 Pro', 'Poco M5', 'Poco M4 Pro', 'Poco C65', 'Poco C40',
  ],
  motorola: [
    'Moto Edge 50 Ultra', 'Moto Edge 50 Pro', 'Moto Edge 40', 'Moto Edge 40 Pro', 'Moto Edge 30', 'Moto Edge 2023', 'Moto Edge 2022',
    'Moto G84', 'Moto G73', 'Moto G54', 'Moto G53', 'Moto G52', 'Moto G42', 'Moto G32', 'Moto G24', 'Moto G23', 'Moto G22',
    'Moto G Stylus (2023)', 'Moto G Power (2022)', 'Moto G Play (2023)',
    'Moto E40', 'Moto E32', 'Moto E22', 'Moto E13', 'Moto E7',
    'Motorola Razr 40 Ultra', 'Motorola Razr 40', 'Motorola Razr 2022',
  ],
  huawei: [
    'Huawei P60 Pro', 'Huawei P60', 'Huawei P50 Pro', 'Huawei P50', 'Huawei P40 Pro', 'Huawei P40', 'Huawei P30 Pro', 'Huawei P30',
    'Huawei Mate 60 Pro', 'Huawei Mate 50 Pro', 'Huawei Mate 50', 'Huawei Mate 40 Pro',
    'Huawei Nova 12', 'Huawei Nova 11', 'Huawei Nova 10', 'Huawei Nova 9', 'Huawei Y9', 'Huawei Y7', 'Huawei Y6',
    'Huawei MatePad 11', 'Huawei MatePad Pro',
  ],
  oppo: [
    'Oppo Find X6 Pro', 'Oppo Find X5 Pro', 'Oppo Find X5', 'Oppo Find X3',
    'Oppo Reno 11 Pro', 'Oppo Reno 11', 'Oppo Reno 10', 'Oppo Reno 8', 'Oppo Reno 7', 'Oppo Reno 6',
    'Oppo A98', 'Oppo A78', 'Oppo A77', 'Oppo A74', 'Oppo A58', 'Oppo A57', 'Oppo A54', 'Oppo A17', 'Oppo A16',
  ],
  realme: [
    'Realme 12 Pro+', 'Realme 12 Pro', 'Realme 12', 'Realme 11 Pro+', 'Realme 11', 'Realme 10', 'Realme 9', 'Realme 8',
    'Realme C67', 'Realme C55', 'Realme C53', 'Realme C35', 'Realme C33', 'Realme C25', 'Realme C21',
    'Realme GT 5', 'Realme GT Neo 5', 'Realme GT 2 Pro', 'Realme Narzo 60',
  ],
  vivo: [
    'Vivo X100 Pro', 'Vivo X90 Pro', 'Vivo X90', 'Vivo X80', 'Vivo V29', 'Vivo V27', 'Vivo V25', 'Vivo V23', 'Vivo V21',
    'Vivo Y36', 'Vivo Y35', 'Vivo Y33s', 'Vivo Y27', 'Vivo Y22', 'Vivo Y20', 'Vivo Y17', 'Vivo Y16',
  ],
  honor: [
    'Honor Magic 6 Pro', 'Honor Magic 5 Pro', 'Honor Magic 5', 'Honor Magic 4',
    'Honor 90', 'Honor 70', 'Honor 50', 'Honor X9b', 'Honor X9', 'Honor X8', 'Honor X7', 'Honor X6', 'Honor X5',
  ],
  google: [
    'Pixel 9 Pro', 'Pixel 9', 'Pixel 8 Pro', 'Pixel 8', 'Pixel 8a', 'Pixel 7 Pro', 'Pixel 7', 'Pixel 7a',
    'Pixel 6 Pro', 'Pixel 6', 'Pixel 6a', 'Pixel 5', 'Pixel Fold',
  ],
  oneplus: [
    'OnePlus 12', 'OnePlus 11', 'OnePlus 10 Pro', 'OnePlus 10T', 'OnePlus 9 Pro', 'OnePlus 9',
    'OnePlus Nord 3', 'OnePlus Nord 2T', 'OnePlus Nord CE 3', 'OnePlus Nord N30', 'OnePlus Nord N20',
  ],
  tecno: [
    'Tecno Camon 30', 'Tecno Camon 20', 'Tecno Spark 20', 'Tecno Spark 10', 'Tecno Spark Go', 'Tecno Pova 6', 'Tecno Pova 5', 'Tecno Phantom V Fold',
  ],
  infinix: [
    'Infinix Note 40', 'Infinix Note 30', 'Infinix Hot 40', 'Infinix Hot 30', 'Infinix Hot 20', 'Infinix Smart 8', 'Infinix Zero 30',
  ],
  zte: [
    'ZTE Blade A73', 'ZTE Blade A53', 'ZTE Blade V40', 'ZTE Blade V30', 'ZTE Axon 50', 'ZTE Nubia Z60',
  ],
  lenovo: [
    'IdeaPad Slim 3', 'IdeaPad 3', 'IdeaPad 5', 'IdeaPad Gaming 3', 'Legion 5', 'Legion 5 Pro', 'Legion Slim 5',
    'ThinkPad E14', 'ThinkPad E15', 'ThinkPad T14', 'ThinkPad X1 Carbon', 'Yoga Slim 7', 'Yoga 7i',
    'Tab M10', 'Tab P11', 'Tab P12',
  ],
  hp: [
    'HP Pavilion 14', 'HP Pavilion 15', 'HP Pavilion x360', 'HP Victus 15', 'HP Victus 16', 'HP Omen 16',
    'HP Envy x360', 'HP Spectre x360', 'HP EliteBook 840', 'HP ProBook 450', 'HP 15', 'HP 240 G9', 'HP Laptop 15s',
  ],
  dell: [
    'Dell Inspiron 14', 'Dell Inspiron 15', 'Dell Inspiron 16', 'Dell XPS 13', 'Dell XPS 15', 'Dell XPS 16',
    'Dell Latitude 3420', 'Dell Latitude 5420', 'Dell Latitude 7430', 'Dell Vostro 15', 'Dell G15', 'Dell Alienware m16', 'Dell Alienware m15',
  ],
  asus: [
    'Asus VivoBook 14', 'Asus VivoBook 15', 'Asus VivoBook Pro', 'Asus ZenBook 14', 'Asus ZenBook Duo',
    'Asus ROG Strix G15', 'Asus ROG Zephyrus G14', 'Asus TUF Gaming F15', 'Asus TUF Gaming A15', 'Asus ExpertBook B1',
  ],
  acer: [
    'Acer Aspire 3', 'Acer Aspire 5', 'Acer Aspire 7', 'Acer Nitro 5', 'Acer Nitro V', 'Acer Swift 3', 'Acer Swift Go',
    'Acer Predator Helios 300', 'Acer Predator Helios Neo', 'Acer TravelMate P2', 'Acer Chromebook 314',
  ],
  msi: [
    'MSI Katana 15', 'MSI Cyborg 15', 'MSI Thin GF63', 'MSI Modern 14', 'MSI Stealth 16', 'MSI Raider GE78', 'MSI Prestige 14',
  ],
  lg: [
    'LG K62', 'LG K52', 'LG K42', 'LG Velvet', 'LG Wing', 'LG Gram 14', 'LG Gram 16', 'LG Gram 17',
  ],
  nokia: [
    'Nokia G60', 'Nokia G42', 'Nokia G21', 'Nokia G11', 'Nokia C32', 'Nokia C22', 'Nokia C12', 'Nokia XR21', 'Nokia XR20', 'Nokia X30',
  ],
  sony: [
    'Sony Xperia 1 V', 'Sony Xperia 5 V', 'Sony Xperia 10 V', 'Sony Xperia 1 IV',
    'Sony Alpha A7 IV', 'Sony Alpha A7 III', 'Sony Alpha A7C', 'Sony Alpha A6700', 'Sony Alpha A6400', 'Sony ZV-E10', 'Sony ZV-1', 'Sony RX100 VII', 'Sony FX30',
    'Sony PlayStation 5', 'Sony PlayStation 4',
  ],
  canon: [
    'Canon EOS R5', 'Canon EOS R6 Mark II', 'Canon EOS R6', 'Canon EOS R7', 'Canon EOS R8', 'Canon EOS R10', 'Canon EOS R50', 'Canon EOS R100',
    'Canon EOS 90D', 'Canon EOS Rebel T8i', 'Canon PowerShot G7 X Mark III',
  ],
  nintendo: [
    'Nintendo Switch OLED', 'Nintendo Switch', 'Nintendo Switch Lite',
  ],
  otras: ['Otro modelo'],
};

/** Logo (slug de simple-icons) y color de marca para chips/monogramas. */
export const BRAND_META: Record<string, { slug?: string; color: string }> = {
  samsung: { slug: 'samsung', color: '#1428A0' },
  apple: { slug: 'apple', color: '#1d1d1f' },
  xiaomi: { slug: 'xiaomi', color: '#FF6900' },
  motorola: { slug: 'motorola', color: '#5C92FA' },
  huawei: { slug: 'huawei', color: '#FF0000' },
  oppo: { slug: 'oppo', color: '#1BA784' },
  realme: { slug: 'realme', color: '#FFC915' },
  vivo: { slug: 'vivo', color: '#415FFF' },
  honor: { slug: 'honor', color: '#0099FF' },
  redmi: { slug: 'xiaomi', color: '#FF6900' },
  poco: { color: '#F7C600' },
  google: { slug: 'google', color: '#4285F4' },
  oneplus: { slug: 'oneplus', color: '#EB0029' },
  tecno: { color: '#004FA3' },
  infinix: { color: '#1B9C85' },
  zte: { slug: 'zte', color: '#0055A5' },
  lenovo: { slug: 'lenovo', color: '#E2231A' },
  hp: { slug: 'hp', color: '#0096D6' },
  dell: { slug: 'dell', color: '#007DB8' },
  asus: { slug: 'asus', color: '#00539B' },
  acer: { slug: 'acer', color: '#83B81A' },
  msi: { slug: 'msibusiness', color: '#C8102E' },
  lg: { slug: 'lg', color: '#A50034' },
  nokia: { slug: 'nokia', color: '#124191' },
  sony: { slug: 'sony', color: '#1d1d1f' },
  canon: { slug: 'canon', color: '#D32026' },
  nikon: { slug: 'nikon', color: '#FFE100' },
  fujifilm: { slug: 'fujifilm', color: '#ED1A3A' },
  panasonic: { slug: 'panasonic', color: '#0033A0' },
  gopro: { slug: 'gopro', color: '#000000' },
  tcl: { slug: 'tcl', color: '#000000' },
  hisense: { slug: 'hisense', color: '#00843D' },
  philips: { slug: 'philips', color: '#0066CC' },
  kalley: { color: '#E2231A' },
  nintendo: { slug: 'nintendoswitch', color: '#E60012' },
  microsoft: { slug: 'xbox', color: '#107C10' },
  jbl: { slug: 'jbl', color: '#FF3300' },
  bose: { slug: 'bose', color: '#000000' },
  // --- Vehículos: carros ---
  chevrolet: { slug: 'chevrolet', color: '#C5A572' },
  renault: { slug: 'renault', color: '#111111' },
  mazda: { slug: 'mazda', color: '#101010' },
  toyota: { slug: 'toyota', color: '#EB0A1E' },
  kia: { slug: 'kia', color: '#05141F' },
  nissan: { slug: 'nissan', color: '#C3002F' },
  hyundai: { slug: 'hyundai', color: '#002C5F' },
  ford: { slug: 'ford', color: '#00095B' },
  volkswagen: { slug: 'volkswagen', color: '#001E50' },
  mercedes: { slug: 'mercedes', color: '#111111' },
  bmw: { slug: 'bmw', color: '#16588E' },
  // --- Vehículos: motos ---
  yamaha: { color: '#E60012' },
  honda: { slug: 'honda', color: '#E60012' },
  bajaj: { color: '#1351A3' },
  suzuki: { slug: 'suzuki', color: '#E30613' },
  akt: { color: '#E2231A' },
  hero: { color: '#DA1A32' },
  ktm: { slug: 'ktm', color: '#FF6600' },
  tvs: { color: '#007AC2' },
  kawasaki: { slug: 'kawasaki', color: '#4CAF50' },
  victory: { color: '#111111' },
  // --- Vehículos: bicicletas ---
  trek: { slug: 'trek', color: '#E81E25' },
  gw: { color: '#E2231A' },
  specialized: { color: '#E50000' },
  giant: { color: '#0072CE' },
  scott: { color: '#111111' },
  optimus: { color: '#1351A3' },
  venzo: { color: '#E2231A' },
  gios: { color: '#1E5BA8' },
  otras: { color: '#64748b' },
};

/** Qué marcas se muestran según la categoría de equipo. */
export const DEVICE_BRANDS: Record<string, string[]> = {
  celular: [
    'samsung', 'apple', 'xiaomi', 'motorola', 'huawei', 'oppo', 'realme', 'vivo',
    'honor', 'redmi', 'poco', 'google', 'oneplus', 'tecno', 'infinix', 'zte', 'lg', 'nokia', 'otras',
  ],
  tablet: ['apple', 'samsung', 'xiaomi', 'huawei', 'lenovo', 'honor', 'otras'],
  pc: ['lenovo', 'hp', 'dell', 'asus', 'acer', 'msi', 'apple', 'lg', 'otras'],
  otros: ['sony', 'canon', 'nintendo', 'samsung', 'lg', 'apple', 'otras'],
};

/** Marcas para una categoría (las personalizadas muestran todas). */
export function brandsForCategory(categoryId: string): BrandOption[] {
  const ids = DEVICE_BRANDS[categoryId];
  if (!ids) return BRAND_OPTIONS;
  const set = new Set(ids);
  const list = BRAND_OPTIONS.filter((b) => set.has(b.id));
  return list.length > 0 ? list : BRAND_OPTIONS;
}

/**
 * Tipo de producto (kind) para adaptar marcas y fallas a categorías personalizadas.
 * Las categorías base mapean directo; las personalizadas se infieren por su nombre.
 */
export type ProductKind = 'phone' | 'pc' | 'camera' | 'tv' | 'console' | 'audio' | 'generic';

export const BRANDS_BY_KIND: Record<ProductKind, string[]> = {
  phone: DEVICE_BRANDS.celular,
  pc: DEVICE_BRANDS.pc,
  camera: ['canon', 'nikon', 'sony', 'fujifilm', 'panasonic', 'gopro', 'otras'],
  tv: ['samsung', 'lg', 'sony', 'tcl', 'hisense', 'philips', 'kalley', 'otras'],
  console: ['sony', 'microsoft', 'nintendo', 'otras'],
  audio: ['sony', 'jbl', 'bose', 'samsung', 'otras'],
  generic: BRAND_OPTIONS.map((b) => b.id),
};

export function brandsForKind(kind: ProductKind): BrandOption[] {
  const set = new Set(BRANDS_BY_KIND[kind] ?? []);
  const list = BRAND_OPTIONS.filter((b) => set.has(b.id));
  return list.length > 0 ? list : BRAND_OPTIONS;
}

/** Fallas frecuentes por tipo de producto (un clic en recepción). */
export const FAULTS_BY_KIND: Record<ProductKind, CommonFault[]> = {
  phone: COMMON_FAULTS,
  pc: [
    { id: 'no-enciende', label: 'No enciende', declaredFault: 'No enciende', repairWork: 'Diagnóstico de alimentación y placa' },
    { id: 'pantalla-laptop', label: 'Pantalla', declaredFault: 'Pantalla rota o sin imagen', repairWork: 'Cambio de panel LCD/LED' },
    { id: 'bateria-laptop', label: 'Batería', declaredFault: 'Batería no carga / poca duración', repairWork: 'Cambio de batería de portátil' },
    { id: 'no-carga-pc', label: 'No carga', declaredFault: 'No carga / cargador no reconocido', repairWork: 'Revisión pin de carga y cargador' },
    { id: 'sobrecalienta', label: 'Sobrecalienta', declaredFault: 'Se apaga por temperatura', repairWork: 'Limpieza y cambio de pasta térmica' },
    { id: 'teclado', label: 'Teclado', declaredFault: 'Teclas no responden', repairWork: 'Cambio de teclado' },
    { id: 'disco', label: 'Disco / SSD', declaredFault: 'Lentitud o no arranca el sistema', repairWork: 'Cambio de disco / SSD y migración' },
    { id: 'software-pc', label: 'Software / virus', declaredFault: 'Virus o sistema dañado', repairWork: 'Formateo e instalación de sistema' },
  ],
  camera: [
    { id: 'no-enciende-cam', label: 'No enciende', declaredFault: 'No enciende', repairWork: 'Diagnóstico de alimentación' },
    { id: 'no-enfoca', label: 'No enfoca', declaredFault: 'No enfoca o enfoque lento', repairWork: 'Revisión de motor de enfoque' },
    { id: 'lente', label: 'Error de lente', declaredFault: 'Error de lente / objetivo trabado', repairWork: 'Reparación de objetivo' },
    { id: 'sensor', label: 'Sensor / manchas', declaredFault: 'Manchas en las fotos', repairWork: 'Limpieza de sensor' },
    { id: 'obturador', label: 'Obturador', declaredFault: 'Obturador no dispara', repairWork: 'Cambio de obturador' },
    { id: 'tarjeta', label: 'No lee tarjeta', declaredFault: 'No reconoce tarjeta de memoria', repairWork: 'Revisión de slot de memoria' },
    { id: 'bateria-cam', label: 'Batería', declaredFault: 'No carga / no enciende por batería', repairWork: 'Cambio de batería' },
    { id: 'pantalla-cam', label: 'Pantalla / visor', declaredFault: 'Pantalla LCD o visor sin imagen', repairWork: 'Cambio de pantalla / visor' },
  ],
  tv: [
    { id: 'no-enciende-tv', label: 'No enciende', declaredFault: 'No enciende / led parpadea', repairWork: 'Revisión de fuente de poder' },
    { id: 'sin-imagen', label: 'Sin imagen', declaredFault: 'Audio sí, imagen no (backlight)', repairWork: 'Cambio de tiras de backlight' },
    { id: 'sin-sonido-tv', label: 'Sin sonido', declaredFault: 'Imagen sí, sin sonido', repairWork: 'Revisión de placa de audio' },
    { id: 'lineas', label: 'Líneas / manchas', declaredFault: 'Líneas o manchas en pantalla', repairWork: 'Diagnóstico de panel / T-CON' },
    { id: 'hdmi', label: 'Puertos HDMI', declaredFault: 'Puertos HDMI no funcionan', repairWork: 'Reparación de puertos HDMI' },
    { id: 'panel', label: 'Panel roto', declaredFault: 'Pantalla rota', repairWork: 'Cambio de panel (cotizar)' },
    { id: 'smart', label: 'Smart / software', declaredFault: 'Se congela o apps fallan', repairWork: 'Actualización / reset de firmware' },
    { id: 'control', label: 'Control remoto', declaredFault: 'Control no responde', repairWork: 'Reemplazo / emparejado de control' },
  ],
  console: [
    { id: 'no-enciende-con', label: 'No enciende', declaredFault: 'No enciende', repairWork: 'Revisión de fuente de poder' },
    { id: 'no-lee', label: 'No lee discos', declaredFault: 'No lee discos/juegos', repairWork: 'Cambio o calibración de lector' },
    { id: 'sobrecalienta-con', label: 'Sobrecalienta', declaredFault: 'Se apaga por temperatura', repairWork: 'Limpieza y pasta térmica' },
    { id: 'drift', label: 'Joystick / drift', declaredFault: 'Control se mueve solo (drift)', repairWork: 'Cambio de joystick / módulo analógico' },
    { id: 'hdmi-con', label: 'Puerto HDMI', declaredFault: 'Sin video / puerto HDMI dañado', repairWork: 'Cambio de puerto HDMI' },
    { id: 'ventilador', label: 'Ventilador', declaredFault: 'Ruido fuerte del ventilador', repairWork: 'Limpieza / cambio de ventilador' },
    { id: 'almacenamiento', label: 'Almacenamiento', declaredFault: 'Error de disco / almacenamiento', repairWork: 'Cambio de disco / SSD' },
  ],
  audio: [
    { id: 'no-enciende-aud', label: 'No enciende', declaredFault: 'No enciende', repairWork: 'Diagnóstico de alimentación' },
    { id: 'sin-sonido-aud', label: 'Sin sonido', declaredFault: 'No reproduce sonido', repairWork: 'Revisión de amplificador / parlante' },
    { id: 'bateria-aud', label: 'Batería', declaredFault: 'No carga / poca duración', repairWork: 'Cambio de batería' },
    { id: 'bluetooth', label: 'Bluetooth', declaredFault: 'No conecta por Bluetooth', repairWork: 'Revisión de módulo Bluetooth' },
    { id: 'aux', label: 'Conector', declaredFault: 'Conector aux/USB dañado', repairWork: 'Cambio de conector' },
    { id: 'distorsion', label: 'Distorsión', declaredFault: 'Sonido distorsionado', repairWork: 'Revisión de parlante / amplificador' },
  ],
  generic: [
    { id: 'no-enciende-gen', label: 'No enciende', declaredFault: 'No enciende', repairWork: 'Diagnóstico general' },
    { id: 'no-funciona', label: 'No funciona', declaredFault: 'No funciona correctamente', repairWork: 'Diagnóstico general del equipo' },
    { id: 'dano-fisico', label: 'Daño físico', declaredFault: 'Daño físico visible', repairWork: 'Evaluación de daño físico' },
    { id: 'liquido-gen', label: 'Daño líquido', declaredFault: 'Daño por líquido', repairWork: 'Limpieza y diagnóstico' },
    { id: 'ruido', label: 'Hace ruido', declaredFault: 'Ruido anormal', repairWork: 'Diagnóstico mecánico' },
    { id: 'diagnostico-gen', label: 'Diagnóstico', declaredFault: 'Falla por determinar', repairWork: 'Diagnóstico completo' },
  ],
};

export function faultsForKind(kind: ProductKind): CommonFault[] {
  return FAULTS_BY_KIND[kind] ?? FAULTS_BY_KIND.generic;
}

/** Lista plana de todos los modelos con su marca (para búsqueda global). */
export const ALL_MODELS_FLAT: { model: string; brandId: string }[] = Object.entries(DEVICE_MODELS)
  .filter(([id]) => id !== 'otras')
  .flatMap(([brandId, models]) => models.map((model) => ({ model, brandId })));

/** Marca exacta de un modelo conocido (para autoseleccionar). */
export function brandOfModel(model: string): string | null {
  const m = model.trim().toLowerCase();
  if (!m) return null;
  const hit = ALL_MODELS_FLAT.find((x) => x.model.toLowerCase() === m);
  return hit?.brandId ?? null;
}

/** Capacidades de almacenamiento frecuentes */
export const STORAGE_OPTIONS = ['32 GB', '64 GB', '128 GB', '256 GB', '512 GB', '1 TB', '2 TB'];

/** Colores frecuentes de equipos */
export const COLOR_OPTIONS = [
  'Negro', 'Blanco', 'Gris', 'Plata', 'Grafito', 'Azul', 'Azul oscuro', 'Verde', 'Morado',
  'Rosa', 'Dorado', 'Rojo', 'Titanio natural', 'Titanio negro', 'Titanio azul',
];

/** Todas las etiquetas de marca para autocomplete */
export const ALL_BRAND_LABELS = BRAND_OPTIONS.map((b) => b.label);

export function brandIdFromLabel(label: string): string {
  const found = BRAND_OPTIONS.find((b) => b.label.toLowerCase() === label.trim().toLowerCase());
  return found?.id ?? 'otras';
}

export function modelsForBrand(brandIdOrLabel: string): string[] {
  const id = BRAND_OPTIONS.some((b) => b.id === brandIdOrLabel)
    ? brandIdOrLabel
    : brandIdFromLabel(brandIdOrLabel);
  return DEVICE_MODELS[id] ?? DEVICE_MODELS.otras;
}

export function createEmptyOrder(orderNumber: string): import('../types/order').ServiceOrder {
  const today = new Date().toISOString().slice(0, 10);
  return {
    orderNumber,
    date: today,
    clientName: '',
    phone: '',
    document: '',
    email: '',
    status: 'recibido',
    paymentMethod: 'efectivo',
    deviceType: 'celular',
    brand: '',
    model: '',
    imei: '',
    serial: '',
    color: '',
    storage: '',
    powersOn: true,
    accessories: '',
    physicalState: '',
    observations: '',
    declaredFault: '',
    repairWork: '',
    entryDate: today,
    deliveryDate: '',
    budget: 0,
    deposit: 0,
    surchargePercent: 5,
    pattern: '',
    pin: '',
    budgetSignatureDataUrl: null,
  };
}

/** Datos de ejemplo para demo comercial (como el mockup). */
export function createDemoOrder(orderNumber: string): import('../types/order').ServiceOrder {
  const base = createEmptyOrder(orderNumber);
  return {
    ...base,
    clientName: 'Juan Pérez',
    phone: '+57 300 123 4567',
    document: '1.234.567.890',
    email: 'juan.perez@email.com',
    brand: 'samsung',
    model: 'Galaxy S23',
    imei: '354789012345678',
    serial: 'RZ8N20ABCXY',
    color: 'Negro',
    storage: '256 GB',
    powersOn: false,
    accessories: 'Celular + cargador',
    physicalState: 'Equipo con golpes leves en marco inferior. Pantalla sin fisuras visibles.',
    observations: 'Funda negra · rayón esquina superior derecha',
    declaredFault: 'No enciende, se queda en logo de Samsung',
    repairWork: 'Diagnóstico de placa y cambio de módulo de carga',
    budget: 120000,
    deposit: 20000,
  };
}

export { formatCurrency } from '../lib/currency';

export function calcFinancials(order: import('../types/order').ServiceOrder) {
  const surcharge = Math.round(order.budget * (order.surchargePercent / 100));
  const total = order.budget + surcharge;
  const pending = Math.max(0, total - order.deposit);
  return { surcharge, total, pending };
}
