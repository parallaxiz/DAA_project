/**
 * Campus Gate & Internal Traffic Flow Network Configuration
 * Approximated values for VIT Pune (Bibwewadi / Kondhwa Campus)
 * 
 * NOTE: These coordinates and capacities (vehicles/min) are realistic engineering
 * approximations for university campus traffic simulation during morning peak arrival (08:30 - 09:30 AM).
 */

export interface CampusNode {
  id: string;
  name: string;
  type: 'gate' | 'junction' | 'parking' | 'sink';
  lat: number;
  lng: number;
  description: string;
}

export interface CampusEdge {
  id: string;
  source: string;
  target: string;
  capacity: number; // vehicles per minute
  description: string;
}

export interface CampusTrafficNetwork {
  campusName: string;
  sourceNodeId: string;
  sinkNodeId: string;
  nodes: CampusNode[];
  edges: CampusEdge[];
}

export const CAMPUS_NODES: CampusNode[] = [
  {
    id: 'SOURCE_CITY',
    name: 'City Inflow (Pune City / Bibwewadi Roads)',
    type: 'gate',
    lat: 18.4660,
    lng: 73.8670,
    description: 'Incoming commuter traffic feed from Pune arterial roads',
  },
  {
    id: 'GATE_1_INDIRA',
    name: 'Gate 1 (Upper Indira Nagar)',
    type: 'gate',
    lat: 18.4648,
    lng: 73.8675,
    description: 'Northern pedestrian & vehicle security boom barrier',
  },
  {
    id: 'GATE_2_KONDHWA',
    name: 'Gate 2 (Main Kondhwa Entrance)',
    type: 'gate',
    lat: 18.4625,
    lng: 73.8690,
    description: 'South-East 4-lane vehicle access gate with RFID scanners',
  },
  {
    id: 'JUNCTION_A',
    name: 'North Avenue Intersection',
    type: 'junction',
    lat: 18.4640,
    lng: 73.8680,
    description: 'Dividing roundabout towards Computer & Mechanical blocks',
  },
  {
    id: 'JUNCTION_B',
    name: 'Central Oval & Canteen Hub',
    type: 'junction',
    lat: 18.4630,
    lng: 73.8685,
    description: 'Midway transit junction connecting workshops and library ring',
  },
  {
    id: 'PARKING_NORTH',
    name: 'Faculty & Two-Wheeler Bay A',
    type: 'parking',
    lat: 18.4645,
    lng: 73.8687,
    description: 'Reserved faculty bays and student bike parking zone',
  },
  {
    id: 'PARKING_CENTRAL',
    name: 'Main Academic Building Underground & Stilt Bay',
    type: 'parking',
    lat: 18.4635,
    lng: 73.8682,
    description: 'High-density multi-carpool dropoff & parking deck',
  },
  {
    id: 'PARKING_SOUTH',
    name: 'Sports Ground & Workshop Parking Bay B',
    type: 'parking',
    lat: 18.4620,
    lng: 73.8678,
    description: 'Open surface lot adjacent to auditorium & sports complex',
  },
  {
    id: 'CAMPUS_SINK',
    name: 'Academic Core Dispersal (Safe Arrival)',
    type: 'sink',
    lat: 18.4636,
    lng: 73.8682,
    description: 'Absorbing sink representing students safely reaching classrooms',
  },
];

export const CAMPUS_EDGES: CampusEdge[] = [
  // Feeder edges from city arrival
  {
    id: 'e_city_g1',
    source: 'SOURCE_CITY',
    target: 'GATE_1_INDIRA',
    capacity: 25,
    description: 'Northbound access road from Indira Nagar junction',
  },
  {
    id: 'e_city_g2',
    source: 'SOURCE_CITY',
    target: 'GATE_2_KONDHWA',
    capacity: 35,
    description: 'Main Kondhwa 4-lane access avenue',
  },
  // Gate clearances into junctions/lots
  {
    id: 'e_g1_juncA',
    source: 'GATE_1_INDIRA',
    target: 'JUNCTION_A',
    capacity: 18,
    description: 'Security gate barrier 1 throughput',
  },
  {
    id: 'e_g1_parkN',
    source: 'GATE_1_INDIRA',
    target: 'PARKING_NORTH',
    capacity: 8,
    description: 'Direct slip-lane to North Two-Wheeler lot',
  },
  {
    id: 'e_g2_juncB',
    source: 'GATE_2_KONDHWA',
    target: 'JUNCTION_B',
    capacity: 22,
    description: 'Security gate barrier 2 throughput',
  },
  {
    id: 'e_g2_parkS',
    source: 'GATE_2_KONDHWA',
    target: 'PARKING_SOUTH',
    capacity: 14,
    description: 'Direct access lane to South open lot',
  },
  // Internal distributions
  {
    id: 'e_juncA_juncB',
    source: 'JUNCTION_A',
    target: 'JUNCTION_B',
    capacity: 10,
    description: 'Internal central link road between blocks',
  },
  {
    id: 'e_juncA_parkC',
    source: 'JUNCTION_A',
    target: 'PARKING_CENTRAL',
    capacity: 15,
    description: 'Approach ramp to central academic deck',
  },
  {
    id: 'e_juncB_parkC',
    source: 'JUNCTION_B',
    target: 'PARKING_CENTRAL',
    capacity: 12,
    description: 'Approach avenue to central deck from canteen side',
  },
  {
    id: 'e_juncB_parkS',
    source: 'JUNCTION_B',
    target: 'PARKING_SOUTH',
    capacity: 10,
    description: 'Connector lane to South sports parking',
  },
  // Sinks to destination
  {
    id: 'e_parkN_sink',
    source: 'PARKING_NORTH',
    target: 'CAMPUS_SINK',
    capacity: 12,
    description: 'Walkway and passenger discharge North',
  },
  {
    id: 'e_parkC_sink',
    source: 'PARKING_CENTRAL',
    target: 'CAMPUS_SINK',
    capacity: 25,
    description: 'Central elevator and pedestrian concourse capacity',
  },
  {
    id: 'e_parkS_sink',
    source: 'PARKING_SOUTH',
    target: 'CAMPUS_SINK',
    capacity: 15,
    description: 'Walkway and passenger discharge South',
  },
];

export const VIT_CAMPUS_NETWORK: CampusTrafficNetwork = {
  campusName: 'VIT Pune Kondhwa / Bibwewadi Campus',
  sourceNodeId: 'SOURCE_CITY',
  sinkNodeId: 'CAMPUS_SINK',
  nodes: CAMPUS_NODES,
  edges: CAMPUS_EDGES,
};

export default VIT_CAMPUS_NETWORK;

