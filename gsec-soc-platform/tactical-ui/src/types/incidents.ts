export interface EnterpriseIncident {
  id: string;
  name: string;
  threatType: 
    | 'ZERO_DAY_EXPLOIT' 
    | 'PHISHING_CAMPAIGN' 
    | 'CREDENTIAL_SPRAY' 
    | 'STEALTH_RECON' 
    | 'SUPPLY_CHAIN' 
    | 'FIRMWARE_IMPLANT' 
    | 'RANSOMWARE_STAGING' 
    | 'AI_POISONING';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  
  // Threat Creation / Infrastructure Origin
  sourceLocation: string;
  sourceCountry: string;
  sourceIp: string;
  coordinates: [number, number]; // Strictly [longitude, latitude]
  asn: string;
  asnOrg: string;
  cveId: string;
  payloadHashSha256: string;
  networkProtocol: string;
  targetedPort: number;
  mitreTacticId: string;
  mitreTacticName: string;
  ebpfHookName: string;
  iptablesRule: string;

  // Victim Scope & Blast Radius
  targetScope: string;
  domainTld: string;
  affectedRegion: string;
  targetCoordinates: [number, number]; // Strictly [longitude, latitude]
  targetEntity: string;
  blastRadiusKm: number;
  blastRadiusDescription: string;
  blastRadiusSubnets: string[];
  affectedAssetCount: number;

  // VirusTotal Threat Telemetry
  vtDetectionRatio: string;
  vtStatus: 'ZERO_DAY_UNDETECTED' | 'EARLY_BEHAVIOR_ANOMALY' | 'SIGNATURE_LOCKED';
  
  quarantineStatus: 'ACTIVE_BREACH' | 'QUARANTINE_PENDING' | 'CONTAINED';
  dayDetected: number;
  description: string;
  impact: string;
  reconSteps: string[];
  initialBriefing: string;
}

export const ENTERPRISE_INCIDENTS: EnterpriseIncident[] = [
  {
    id: 'INC-01',
    name: 'Zero-Day Phishing Bancario Fraudulento',
    threatType: 'PHISHING_CAMPAIGN',
    severity: 'CRITICAL',
    sourceLocation: 'Chapultepec, CDMX',
    sourceCountry: 'Mexico',
    sourceIp: '187.189.42.10',
    coordinates: [-99.1818, 19.4204],
    asn: 'AS8151',
    asnOrg: 'Uninet S.A. de C.V. (Telmex)',
    cveId: 'CVE-2026-0DAY-MX01',
    payloadHashSha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    networkProtocol: 'TCP / TLS 1.3',
    targetedPort: 443,
    mitreTacticId: 'T1566.002',
    mitreTacticName: 'Spearphishing Link',
    ebpfHookName: 'xdp_drop_regional_tld',
    iptablesRule: 'iptables -t raw -I PREROUTING -s 187.189.42.10/32 -j DROP',
    targetScope: 'REGIONAL_MX',
    domainTld: '.mx (Mexico - Restringido)',
    affectedRegion: 'Entidades Financieras .mx (Sonda Managua)',
    targetCoordinates: [-99.1332, 19.4326],
    targetEntity: 'Portal Transaccional Corporativo',
    blastRadiusKm: 650,
    blastRadiusDescription: 'Sector Financiero .mx (CDMX, Monterrey, Guadalajara y Sonda Managua)',
    blastRadiusSubnets: ['187.189.0.0/16', '201.144.0.0/18'],
    affectedAssetCount: 142,
    impact: 'Suplantacion de certificado SSL bancario con captura de tokens OTP',
    vtDetectionRatio: '0/72 Motores (Inedito)',
    vtStatus: 'ZERO_DAY_UNDETECTED',
    quarantineStatus: 'ACTIVE_BREACH',
    dayDetected: 15,
    description: 'Infraestructura hostil en Chapultepec utilizando dominios .mx falsificados. La telemetria VirusTotal no registra firmas comerciales (0/72). Correlacionado con consultas previas desde Managua.',
    reconSteps: [
      'Triangulando registros DNS del dominio fraudulento .mx...',
      'Rastreando saltos BGP hacia Chapultepec, CDMX (187.189.42.10)...',
      'Consultando telemetria VirusTotal: 0/72 motores (Zero-Day Inedito)...',
      'Fijando coordenadas en Chapultepec, CDMX. Aislamiento requerido.',
    ],
    initialBriefing: 'Alerta SecOps: Detectada campana bancaria zero-day en Chapultepec, CDMX. En VirusTotal figura 0/72. Al ser un TLD .mx, el alcance se concentra en clientes de dicha jurisdiccion.',
  },
  {
    id: 'INC-02',
    name: 'Exfiltracion C2 TLS en SQL Vault',
    threatType: 'ZERO_DAY_EXPLOIT',
    severity: 'CRITICAL',
    sourceLocation: 'Sofia',
    sourceCountry: 'Bulgaria',
    sourceIp: '194.26.29.112',
    coordinates: [23.3219, 42.6977],
    asn: 'AS48282',
    asnOrg: 'FlokiNET Bulletproof VPS',
    cveId: 'CVE-2026-1189-PGX',
    payloadHashSha256: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945',
    networkProtocol: 'TCP / mTLS Encapsulated',
    targetedPort: 5432,
    mitreTacticId: 'T1048.003',
    mitreTacticName: 'Exfiltration Over Unencrypted/TLS Protocol',
    ebpfHookName: 'cilium_bpf_block_vault_egress',
    iptablesRule: 'iptables -A FORWARD -s 194.26.29.112 -p tcp --dport 5432 -j DROP',
    targetScope: 'GLOBAL',
    domainTld: '.bg / .com (Cloud Trunk)',
    affectedRegion: 'Sede Central Malaga (ETSII UMA Vault)',
    targetCoordinates: [-4.4214, 36.7213],
    targetEntity: 'DuckDB & PostgreSQL Master Vault',
    blastRadiusKm: 1200,
    blastRadiusDescription: 'Sede Central Málaga & Nodos Réplica Cloud en Frankfurt/Dublín',
    blastRadiusSubnets: ['192.168.10.0/24', '10.244.3.0/24', '172.16.50.0/24'],
    affectedAssetCount: 28,
    impact: 'Exfiltracion de 14.2 GB de esquemas confidenciales mediante tunel mTLS',
    vtDetectionRatio: '0/72 Motores (Inedito)',
    vtStatus: 'ZERO_DAY_UNDETECTED',
    quarantineStatus: 'ACTIVE_BREACH',
    dayDetected: 15,
    description: 'Tunel clandestino hacia VPS bulletproof en Sofia. El patron de trafico supera el umbral historico detectado por el motor DuckDB OLAP.',
    reconSteps: [
      'Interceptando flujo mTLS en gateway de salida perimetral...',
      'Rastreando saltos BGP hacia Sofia, Bulgaria (194.26.29.112)...',
      'Correlacionando volumen con registros analiticos DuckDB...',
      'Fijando coordenadas en Sofia. Regla DROP kernel preparada.',
    ],
    initialBriefing: 'Alerta maxima. El SQL Vault registra fuga activa hacia Sofia, Bulgaria (194.26.29.112). Sin deteccion comercial previa. Contencion requerida.',
  },
  {
    id: 'INC-03',
    name: 'Supply Chain NPM Package Poisoning',
    threatType: 'SUPPLY_CHAIN',
    severity: 'HIGH',
    sourceLocation: 'Jurong East',
    sourceCountry: 'Singapur',
    sourceIp: '119.82.11.45',
    coordinates: [103.7436, 1.3329],
    asn: 'AS4657',
    asnOrg: 'StarHub Internet Gateway',
    cveId: 'CVE-2026-NPM-7721',
    payloadHashSha256: '992a83fbb09028a38ec8b39414271810c9ef4444a1b020188ef7b2820a2e7832',
    networkProtocol: 'HTTPS / WebDAV',
    targetedPort: 443,
    mitreTacticId: 'T1195.002',
    mitreTacticName: 'Compromise Software Dependencies',
    ebpfHookName: 'cilium_l7_block_registry',
    iptablesRule: 'iptables -A INPUT -s 119.82.11.45 -j DROP',
    targetScope: 'GLOBAL',
    domainTld: '.sg (Registry Mirror)',
    affectedRegion: 'Pipelines CI/CD & Despliegues K8s',
    targetCoordinates: [8.6821, 50.1109],
    targetEntity: 'Repositorio Central de Artefactos',
    blastRadiusKm: 1800,
    blastRadiusDescription: 'Pipelines CI/CD, Clusters K8s y Espejos de Registro en Europa Central',
    blastRadiusSubnets: ['10.100.0.0/16', '10.200.0.0/16'],
    affectedAssetCount: 64,
    impact: 'Inyeccion de binarios ofuscados en dependencias de compilacion',
    vtDetectionRatio: '1/72 Motores (Heuristica Temprana)',
    vtStatus: 'EARLY_BEHAVIOR_ANOMALY',
    quarantineStatus: 'ACTIVE_BREACH',
    dayDetected: 14,
    description: 'Repositorio espejo en Jurong East distribuyendo versiones alteradas de modulos criptograficos en los pipelines de integracion continua.',
    reconSteps: [
      'Comprobando hashes SHA-256 de paquetes descargados...',
      'Detectando discrepancia en la firma binaria de Singapur...',
      'Aislando el registro espejo mediante politica Cilium L7...',
    ],
    initialBriefing: 'Alerta de cadena de suministro. Inyeccion de dependencias toxicas desde Jurong East, Singapur. Requiere corte de sincronizacion.',
  },
  {
    id: 'INC-04',
    name: 'Credential Spraying Distribuido & Bypass MFA',
    threatType: 'CREDENTIAL_SPRAY',
    severity: 'HIGH',
    sourceLocation: 'Sao Paulo',
    sourceCountry: 'Brasil',
    sourceIp: '177.136.240.18',
    coordinates: [-46.6333, -23.5505],
    asn: 'AS28573',
    asnOrg: 'Claro Brasil / Net Servicos',
    cveId: 'CVE-2026-MFA-FATIGUE',
    payloadHashSha256: 'a1b2c3d4e5f60718293a4b5c6d7e8f901234567890abcdef1234567890abcdef',
    networkProtocol: 'RADIUS / SAML SSO',
    targetedPort: 1812,
    mitreTacticId: 'T1110.003',
    mitreTacticName: 'Password Spraying',
    ebpfHookName: 'xdp_ratelimit_radius',
    iptablesRule: 'iptables -A INPUT -p udp --dport 1812 -s 177.136.240.18 -j DROP',
    targetScope: 'REGIONAL_BR',
    domainTld: '.br (Brasil)',
    affectedRegion: 'Pasarela VPN de Acceso Remoto',
    targetCoordinates: [-3.7038, 40.4168],
    targetEntity: 'Gateway SSO Clave UMA',
    blastRadiusKm: 850,
    blastRadiusDescription: 'Pasarelas de Autenticación SSO y Red de Acceso Remoto LATAM-Iberia',
    blastRadiusSubnets: ['177.136.0.0/16', '194.224.0.0/18'],
    affectedAssetCount: 4800,
    impact: '4,800 peticiones de autenticacion concurrentes con fatiga de notificaciones push',
    vtDetectionRatio: '0/72 Motores (Inedito)',
    vtStatus: 'ZERO_DAY_UNDETECTED',
    quarantineStatus: 'ACTIVE_BREACH',
    dayDetected: 13,
    description: 'Botnet residencial en Sao Paulo realizando ataques lentos y distribuidos contra la pasarela de autenticacion federada.',
    reconSteps: [
      'Correlacionando picos de intentos fallidos de autenticacion...',
      'Geolocalizando nodos botnet en Sao Paulo, Brasil...',
      'Preparando baneo por subred en el servicio PAM...',
    ],
    initialBriefing: 'Ataque de pulverizacion de credenciales desde Sao Paulo, Brasil. Intentos masivos contra el gateway SSO con solicitudes push fraudulentas.',
  },
  {
    id: 'INC-05',
    name: 'Kubernetes API SSRF & Token Exfiltration',
    threatType: 'ZERO_DAY_EXPLOIT',
    severity: 'CRITICAL',
    sourceLocation: 'Ashburn, VA',
    sourceCountry: 'Estados Unidos',
    sourceIp: '54.210.182.90',
    coordinates: [-77.4874, 39.0438],
    asn: 'AS14618',
    asnOrg: 'Amazon Web Services (AWS us-east-1)',
    cveId: 'CVE-2026-K8S-SSRF',
    payloadHashSha256: '7c9f82d1a3b5c6e8f0a2d4b6c8e0f2a4b6c8e0f2a4b6c8e0f2a4b6c8e0f2a4b6',
    networkProtocol: 'HTTPS / K8s REST API',
    targetedPort: 6443,
    mitreTacticId: 'T1068',
    mitreTacticName: 'Exploitation for Privilege Escalation',
    ebpfHookName: 'cilium_k8s_api_restrict',
    iptablesRule: 'iptables -A INPUT -s 54.210.182.90 -p tcp --dport 6443 -j DROP',
    targetScope: 'GLOBAL',
    domainTld: '.cloud / .internal',
    affectedRegion: 'Plataforma K8s de Microservicios',
    targetCoordinates: [-77.4874, 39.0438],
    targetEntity: 'Kube-Apiserver Control Plane',
    blastRadiusKm: 2200,
    blastRadiusDescription: 'Clusters de Microservicios Kubernetes (AWS us-east-1 & eu-central-1)',
    blastRadiusSubnets: ['172.31.0.0/16', '10.96.0.0/12'],
    affectedAssetCount: 312,
    impact: 'Elevacion no autorizada a cluster-admin y lectura de secretos etcd',
    vtDetectionRatio: '0/72 Motores (Inedito)',
    vtStatus: 'ZERO_DAY_UNDETECTED',
    quarantineStatus: 'ACTIVE_BREACH',
    dayDetected: 12,
    description: 'Vulnerabilidad zero-day en el manejador de peticiones proxy del API server permitiendo SSRF hacia el daemon etcd local.',
    reconSteps: [
      'Detectando llamadas REST anomalas hacia endpoints /api/v1/namespaces/kube-system/secrets...',
      'Triangulando origen en instancia EC2 en Ashburn, Virginia...',
      'Inyectando NetworkPolicy de rechazo de trafico externo...',
    ],
    initialBriefing: 'Alerta critica en el orquestador. SSRF activo contra el plano de control Kubernetes desde Ashburn, EE.UU. Requiere aislamiento perimetral del puerto 6443.',
  },
  {
    id: 'INC-06',
    name: 'Firmware UEFI Implant en Routers de Borde',
    threatType: 'FIRMWARE_IMPLANT',
    severity: 'CRITICAL',
    sourceLocation: 'Shibuya, Tokio',
    sourceCountry: 'Japon',
    sourceIp: '133.242.18.9',
    coordinates: [139.7016, 35.6580],
    asn: 'AS9370',
    asnOrg: 'Sakura Internet Inc.',
    cveId: 'CVE-2026-UEFI-SPI09',
    payloadHashSha256: '3344556677889900aabbccddeeff0011223344556677889900aabbccddeeff00',
    networkProtocol: 'BGP / Raw IP Sockets',
    targetedPort: 179,
    mitreTacticId: 'T1542.001',
    mitreTacticName: 'System Firmware Compromise',
    ebpfHookName: 'xdp_hardware_integrity_guard',
    iptablesRule: 'iptables -A PREROUTING -t raw -s 133.242.18.9 -j DROP',
    targetScope: 'GLOBAL',
    domainTld: '.jp (Japon)',
    affectedRegion: 'Enrutador WAN de Fibra Óptica Troncal',
    targetCoordinates: [-4.4214, 36.7213],
    targetEntity: 'Borde BGP Cisco ASR 9000',
    blastRadiusKm: 1500,
    blastRadiusDescription: 'Troncales WAN de Fibra Óptica y Enrutadores de Conmutación BGP de Núcleo',
    blastRadiusSubnets: ['195.77.0.0/19', '212.106.0.0/19'],
    affectedAssetCount: 16,
    impact: 'Modificacion persistente de la memoria flash SPI del hardware de conmutacion',
    vtDetectionRatio: '0/72 Motores (Inedito)',
    vtStatus: 'ZERO_DAY_UNDETECTED',
    quarantineStatus: 'ACTIVE_BREACH',
    dayDetected: 11,
    description: 'Inyeccion de modulo DXE no firmado en la BIOS de los routers de borde mediante sesiones BGP malformadas desde Tokio.',
    reconSteps: [
      'Comprobando sumas TPM de arranque seguro en routers...',
      'Detectando alteracion de hash en chip SPI flash...',
      'Rastreando paquetes de comando desde Shibuya, Tokio...',
    ],
    initialBriefing: 'Intrusion en capa de firmware de conmutacion. Beaconing procedente de Tokio, Japon. Vulnerabilidad inedita con persistencia a nivel de hardware.',
  },
  {
    id: 'INC-07',
    name: 'Tunel Industrial SCADA Modbus TCP Anomalo',
    threatType: 'ZERO_DAY_EXPLOIT',
    severity: 'HIGH',
    sourceLocation: 'Frankfurt',
    sourceCountry: 'Alemania',
    sourceIp: '82.165.197.1',
    coordinates: [8.6821, 50.1109],
    asn: 'AS3320',
    asnOrg: 'Deutsche Telekom AG',
    cveId: 'CVE-2026-MODBUS-F01',
    payloadHashSha256: '5566778899aabbccddeeff00112233445566778899aabbccddeeff0011223344',
    networkProtocol: 'Modbus TCP / IEC 60870-5-104',
    targetedPort: 502,
    mitreTacticId: 'T0855',
    mitreTacticName: 'Unauthorized Command Message (ICS)',
    ebpfHookName: 'cilium_l7_modbus_filter',
    iptablesRule: 'iptables -A FORWARD -p tcp --dport 502 -s 82.165.197.1 -j DROP',
    targetScope: 'REGIONAL_EU',
    domainTld: '.de (Alemania)',
    affectedRegion: 'Sistemas de Climatizacion & Energia del CPD',
    targetCoordinates: [-4.4214, 36.7213],
    targetEntity: 'Controlador PLC Schneider EcoStruxure',
    blastRadiusKm: 500,
    blastRadiusDescription: 'Sistemas de Climatización Crítica, SCADA y Salas Técnicas de CPD',
    blastRadiusSubnets: ['10.50.100.0/24', '10.50.101.0/24'],
    affectedAssetCount: 12,
    impact: 'Inyeccion de tramas de sobretension en la refrigeracion del centro de datos',
    vtDetectionRatio: '2/72 Motores (ICS Heuristic)',
    vtStatus: 'EARLY_BEHAVIOR_ANOMALY',
    quarantineStatus: 'QUARANTINE_PENDING',
    dayDetected: 10,
    description: 'Trafico Modbus no estandarizado enviado a traves de nodos Tor alemanes intentando alterar los puntos de consigna termica del datacenter.',
    reconSteps: [
      'Analizando tramas en bus OT de planta...',
      'Identificando funcion 0x05 de escritura forzada...',
      'Bloqueando trafico externo en gateway industrial...',
    ],
    initialBriefing: 'Alerta en entorno de infraestructuras criticas. Comandos industriales procedentes de Frankfurt atacando el sistema de refrigeracion del centro de datos.',
  },
  {
    id: 'INC-08',
    name: 'Ransomware Pre-Execution DLL Sideloading',
    threatType: 'RANSOMWARE_STAGING',
    severity: 'HIGH',
    sourceLocation: 'Sydney',
    sourceCountry: 'Australia',
    sourceIp: '139.130.4.5',
    coordinates: [151.2093, -33.8688],
    asn: 'AS1221',
    asnOrg: 'Telstra Global Enterprise',
    cveId: 'CVE-2026-SIDELOAD-AU',
    payloadHashSha256: 'deadbeef1234567890abcdef12345678deadbeef1234567890abcdef12345678',
    networkProtocol: 'SMBv3 / RPC',
    targetedPort: 445,
    mitreTacticId: 'T1574.002',
    mitreTacticName: 'DLL Side-Loading',
    ebpfHookName: 'xdp_block_smb_external',
    iptablesRule: 'iptables -A INPUT -p tcp --dport 445 -s 139.130.4.5 -j DROP',
    targetScope: 'GLOBAL',
    domainTld: '.au (Australia)',
    affectedRegion: 'Estaciones Forenses de Analisis',
    targetCoordinates: [-0.1278, 51.5074],
    targetEntity: 'Servidor de Archivos CIFS / SAMBA',
    blastRadiusKm: 1400,
    blastRadiusDescription: 'Almacenamiento Corporativo CIFS/SMB y Nodos Forenses de Trabajo',
    blastRadiusSubnets: ['172.20.0.0/16', '172.21.0.0/16'],
    affectedAssetCount: 230,
    impact: 'Staging de binarios cifradores antes de la ejecucion masiva',
    vtDetectionRatio: '0/72 Motores (Inedito)',
    vtStatus: 'ZERO_DAY_UNDETECTED',
    quarantineStatus: 'ACTIVE_BREACH',
    dayDetected: 9,
    description: 'Etapa preparatoria de ransomware depositando bibliotecas DLL camufladas en carpetas compartidas de red desde una conexion en Sydney.',
    reconSteps: [
      'Supervisando creacion de archivos .dll en recursos compartidos...',
      'Detectando firma anomala sin reputacion comercial...',
      'Inyectando regla de bloqueo SMB en el firewall perimetral...',
    ],
    initialBriefing: 'Fase de preparacion de ransomware detectada desde Sydney, Australia. Intento de carga lateral de DLL en almacenamiento de archivos.',
  },
  {
    id: 'INC-09',
    name: 'LLM Model Weight Poisoning & Prompt Injection',
    threatType: 'AI_POISONING',
    severity: 'HIGH',
    sourceLocation: 'Bangalore',
    sourceCountry: 'India',
    sourceIp: '103.21.244.0',
    coordinates: [77.5946, 12.9716],
    asn: 'AS9498',
    asnOrg: 'Bharti Airtel Limited',
    cveId: 'CVE-2026-AI-TENSOR9',
    payloadHashSha256: '99887766554433221100ffeeddccbbaa99887766554433221100ffeeddccbbaa',
    networkProtocol: 'gRPC / HTTP/2',
    targetedPort: 8080,
    mitreTacticId: 'T1565.001',
    mitreTacticName: 'Stored Data Manipulation (AI Pipeline)',
    ebpfHookName: 'cilium_grpc_ai_sanitizer',
    iptablesRule: 'iptables -A INPUT -s 103.21.244.0/24 -p tcp --dport 8080 -j DROP',
    targetScope: 'GLOBAL',
    domainTld: '.in (India)',
    affectedRegion: 'Cluster de Inferencia de Inteligencia Artificial',
    targetCoordinates: [-4.4214, 36.7213],
    targetEntity: 'Servidor Triton / vLLM Sentinel Agent',
    blastRadiusKm: 800,
    blastRadiusDescription: 'Granja de Inferencia IA Triton, vLLM y Modelos de Clasificación de SOC',
    blastRadiusSubnets: ['10.80.0.0/20'],
    affectedAssetCount: 8,
    impact: 'Alteracion de pesos tensores para inducir bypass en guardrails de ciberseguridad',
    vtDetectionRatio: '0/72 Motores (Inedito)',
    vtStatus: 'ZERO_DAY_UNDETECTED',
    quarantineStatus: 'ACTIVE_BREACH',
    dayDetected: 8,
    description: 'Trafico gRPC malicioso inyectando artefactos Safetensors corrompidos durante la reentrenabilidad continua del agente de SOC.',
    reconSteps: [
      'Inspeccionando sumas de comprobacion en tensores de pesos...',
      'Identificando vectores de prompt injection de segundo orden...',
      'Cortando conexion gRPC entrante desde Bangalore...',
    ],
    initialBriefing: 'Ataque contra el motor de IA del SOC originado en Bangalore, India. Intento de envenenamiento de pesos del modelo de clasificacion.',
  },
  {
    id: 'INC-10',
    name: 'BGP Route Hijacking & DNS Cache Poisoning',
    threatType: 'STEALTH_RECON',
    severity: 'MEDIUM',
    sourceLocation: 'Johannesburgo',
    sourceCountry: 'Sudafrica',
    sourceIp: '196.25.1.1',
    coordinates: [28.0473, -26.2041],
    asn: 'AS37457',
    asnOrg: 'Liquid Telecommunications Ltd',
    cveId: 'CVE-2026-BGP-ROA',
    payloadHashSha256: '1122334455667788990011223344556677889900112233445566778899001122',
    networkProtocol: 'BGP / DNS over UDP',
    targetedPort: 53,
    mitreTacticId: 'T1584.004',
    mitreTacticName: 'Compromise Infrastructure: DNS Server',
    ebpfHookName: 'xdp_rpki_bgp_validator',
    iptablesRule: 'iptables -A INPUT -s 196.25.1.1 -j DROP',
    targetScope: 'REGIONAL_AFRICA',
    domainTld: '.za (Sudafrica)',
    affectedRegion: 'Resolutores DNS de Borde',
    targetCoordinates: [-4.4214, 36.7213],
    targetEntity: 'Servidores Bind9 / Unbound DNS',
    blastRadiusKm: 950,
    blastRadiusDescription: 'Servidores DNS Autoritativos Bind9 y Tablas de Enrutamiento BGP/RPKI',
    blastRadiusSubnets: ['196.25.0.0/16', '193.146.0.0/16'],
    affectedAssetCount: 65000,
    impact: 'Desvio de prefijos IP corporativos mediante anuncios BGP falsificados',
    vtDetectionRatio: '0/72 Motores (Inedito)',
    vtStatus: 'ZERO_DAY_UNDETECTED',
    quarantineStatus: 'ACTIVE_BREACH',
    dayDetected: 7,
    description: 'Anuncio BGP de prefijo /24 mas especifico originado en Johannesburgo para interceptar resoluciones de nombres corporativas.',
    reconSteps: [
      'Consultando tablas globales RPKI / ROA...',
      'Detectando secuestro de prefijo de red...',
      'Descartando rutas no autenticadas mediante eBPF...',
    ],
    initialBriefing: 'Anuncio BGP no autorizado detectado desde Johannesburgo, Sudafrica. Intento de intercepcion de trafico DNS mediante hijacking de ruta.',
  },
  {
    id: 'INC-11',
    name: 'Quantum-Resistant Key Downgrade Attack',
    threatType: 'ZERO_DAY_EXPLOIT',
    severity: 'HIGH',
    sourceLocation: 'Dubai',
    sourceCountry: 'Emiratos Arabes Unidos',
    sourceIp: '94.200.12.88',
    coordinates: [55.2708, 25.2048],
    asn: 'AS5384',
    asnOrg: 'Emirates Telecommunications Corp (Etisalat)',
    cveId: 'CVE-2026-PQC-DOWNGRADE',
    payloadHashSha256: 'aabbccddeeff00112233445566778899aabbccddeeff00112233445566778899',
    networkProtocol: 'SSHv2 / TLS Kyber-1024',
    targetedPort: 22,
    mitreTacticId: 'T1557',
    mitreTacticName: 'Adversary-in-the-Middle',
    ebpfHookName: 'cilium_enforce_pqc_only',
    iptablesRule: 'iptables -A INPUT -s 94.200.12.88 -p tcp --dport 22 -j DROP',
    targetScope: 'GLOBAL',
    domainTld: '.ae (EAU)',
    affectedRegion: 'Tuneles Criptograficos Post-Cuanticos',
    targetCoordinates: [-4.4214, 36.7213],
    targetEntity: 'Servidor SSH Bastion de Operaciones',
    blastRadiusKm: 1100,
    blastRadiusDescription: 'Bastiones de Acceso SSH con Claves Kyber Post-Cuánticas y Enclaves Seguros',
    blastRadiusSubnets: ['10.10.10.0/24', '10.10.20.0/24'],
    affectedAssetCount: 14,
    impact: 'Forzado de negociacion de claves hacia RSA-2048 vulnerable',
    vtDetectionRatio: '0/72 Motores (Inedito)',
    vtStatus: 'ZERO_DAY_UNDETECTED',
    quarantineStatus: 'ACTIVE_BREACH',
    dayDetected: 6,
    description: 'Manipulacion en transito de suites criptograficas Kyber intentando degradar la seguridad a algoritmos de clave asimetrica clasicos.',
    reconSteps: [
      'Auditando paquetes de handshake SSH en gateway bastion...',
      'Verificando descarte de solicitudes RSA degradadas...',
      'Bloqueando el host de Dubai en el firewall Wan...',
    ],
    initialBriefing: 'Ataque de degradacion criptografica post-cuantica desde Dubai, EAU. El atacante intenta forzar negociacion RSA vulnerable.',
  },
  {
    id: 'INC-12',
    name: 'Mobile MDM Zero-Click Exploit',
    threatType: 'ZERO_DAY_EXPLOIT',
    severity: 'CRITICAL',
    sourceLocation: 'Seul',
    sourceCountry: 'Corea del Sur',
    sourceIp: '211.233.55.10',
    coordinates: [126.9780, 37.5665],
    asn: 'AS4766',
    asnOrg: 'Korea Telecom Corp',
    cveId: 'CVE-2026-MDM-ZEROCLICK',
    payloadHashSha256: 'ff00112233445566778899aabbccddeeff00112233445566778899aabbccddee',
    networkProtocol: 'Apple APNs / Google FCM Push',
    targetedPort: 5223,
    mitreTacticId: 'T1437',
    mitreTacticName: 'Application Layer Protocol Command and Scripting',
    ebpfHookName: 'xdp_mdm_quarantine_hook',
    iptablesRule: 'iptables -A FORWARD -s 211.233.55.10 -j DROP',
    targetScope: 'GLOBAL',
    domainTld: '.kr (Corea)',
    affectedRegion: 'Dispositivos Moviles Corporativos (C-Level)',
    targetCoordinates: [-4.4214, 36.7213],
    targetEntity: 'Servidor de Gestion de Dispositivos MDM',
    blastRadiusKm: 1300,
    blastRadiusDescription: 'Flota Móvil Corporativa C-Level y Pasarelas Apple APNs / Google FCM',
    blastRadiusSubnets: ['10.70.0.0/16'],
    affectedAssetCount: 145,
    impact: 'Instalacion silenciosa de spyware sin interaccion del usuario',
    vtDetectionRatio: '0/72 Motores (Inedito)',
    vtStatus: 'ZERO_DAY_UNDETECTED',
    quarantineStatus: 'ACTIVE_BREACH',
    dayDetected: 5,
    description: 'Paquete de notificaciones push especialmente manipulado explotando un desbordamiento de bufer en el subsistema de perfiles MDM desde Seul.',
    reconSteps: [
      'Aislando dispositivos con tokens push comprometidos...',
      'Rastreando servidor emisor en Seul, Corea del Sur...',
      'Aplicando revocacion masiva de certificados de gestion...',
    ],
    initialBriefing: 'Alerta critica zero-click contra la flota movil de direccion. Carga maliciosa originada en Seul, Corea del Sur atacando perfiles MDM.',
  },
];

// =========================================================================
// Real-Time Honeypot & Forensic Dossier Types
// =========================================================================

export type HoneypotStage = 
  | '1_PROBING' 
  | '2_STAGE2_DOWNLOAD' 
  | '3_CRITICAL_EVASION' 
  | '4_NEUTRALIZED';

export interface HoneypotEvent {
  id: string;
  stage: HoneypotStage;
  timestamp: string;
  secondsElapsed: number;
  title: string;
  commandSnippet: string;
  capturedArtifact: string;
  mitreTactic: string;
  sargentinAnalysis: string;
  isCriticalAlert?: boolean;
}

export interface HoneypotSession {
  incidentId: string;
  active: boolean;
  currentStage: HoneypotStage;
  secondsElapsed: number;
  events: HoneypotEvent[];
  criticalAlertActive: boolean;
  criticalAlertDismissed: boolean;
  analystNotes: string;
  completed: boolean;
}

export interface FullForensicDossier {
  incidentId: string;
  incidentName: string;
  cveId: string;
  sourceIp: string;
  sourceCountry: string;
  asn: string;
  targetEntity: string;
  payloadHashSha256: string;
  rulesEnforced: string[];
  ebpfHook: string;
  honeypotTimeline: HoneypotEvent[];
  analystNotes: string;
  signedAt: string;
  signedBy: string;
  integrityHash: string;
}
