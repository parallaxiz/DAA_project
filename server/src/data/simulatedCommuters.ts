import { allocateFairCost, haversineDistanceKm } from '@campusconnect/shared/algorithms';

export interface SimulatedCommuterRecord {
  id: string;
  email: string;
  full_name: string;
  department: string;
  is_driver: boolean;
  home_lat: number;
  home_lng: number;
  home_label: string;
  heading: number;
  start_time: string;
  end_time: string;
  is_simulated: true;
}

/**
 * 20 realistic simulated Pune student commuters distributed across VIT Pune approach
 * corridors (Kondhwa, Bibwewadi, Katraj, Dhankawadi, Satara Road, Swargate,
 * Karve Nagar, Kothrud, Wanowrie, Magarpatta, Hadapsar) plus Hinjewadi & Baner outliers.
 * IDs 0051..0070 are reserved so they never conflict with existing seed 0001..0042 or fake-person 0099.
 */
export const SIMULATED_PUNE_COMMUTERS: SimulatedCommuterRecord[] = [
  {
    id: '00000000-0000-0000-0000-000000000051',
    email: 'sim.aarav.kulkarni@campusconnect.vit.edu',
    full_name: 'Aarav Kulkarni',
    department: 'Computer Engineering',
    is_driver: false,
    home_lat: 18.4598,
    home_lng: 73.8805,
    home_label: 'Upper Kondhwa (ISKCON Temple)',
    heading: 295,
    start_time: '08:15',
    end_time: '16:45',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000052',
    email: 'sim.meera.deshpande@campusconnect.vit.edu',
    full_name: 'Meera Deshpande',
    department: 'Information Technology',
    is_driver: false,
    home_lat: 18.4692,
    home_lng: 73.8855,
    home_label: 'NIBM Chowk, Kondhwa',
    heading: 250,
    start_time: '08:30',
    end_time: '17:00',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000053',
    email: 'sim.rohan.deshmukh@campusconnect.vit.edu',
    full_name: 'Rohan Deshmukh',
    department: 'Mechanical Engineering',
    is_driver: false,
    home_lat: 18.4712,
    home_lng: 73.8602,
    home_label: 'Sukhsagar Nagar, Bibwewadi',
    heading: 135,
    start_time: '08:00',
    end_time: '16:30',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000054',
    email: 'sim.sneha.joshi@campusconnect.vit.edu',
    full_name: 'Sneha Joshi',
    department: 'Artificial Intelligence & Data Science',
    is_driver: false,
    home_lat: 18.4810,
    home_lng: 73.8548,
    home_label: 'Padmavati, Satara Road',
    heading: 145,
    start_time: '08:30',
    end_time: '17:00',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000055',
    email: 'sim.vivaan.nair@campusconnect.vit.edu',
    full_name: 'Vivaan Nair',
    department: 'Electronics & Telecom',
    is_driver: false,
    home_lat: 18.4685,
    home_lng: 73.8520,
    home_label: 'KK Market, Dhankawadi',
    heading: 110,
    start_time: '08:45',
    end_time: '17:15',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000056',
    email: 'sim.aditi.shinde@campusconnect.vit.edu',
    full_name: 'Aditi Shinde',
    department: 'Computer Engineering',
    is_driver: false,
    home_lat: 18.4575,
    home_lng: 73.8512,
    home_label: 'Bharati Vidyapeeth, Katraj',
    heading: 70,
    start_time: '08:30',
    end_time: '17:00',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000057',
    email: 'sim.karan.gokhale@campusconnect.vit.edu',
    full_name: 'Karan Gokhale',
    department: 'Civil Engineering',
    is_driver: true,
    home_lat: 18.4480,
    home_lng: 73.8588,
    home_label: 'Katraj Chowk, Satara Road',
    heading: 30,
    start_time: '08:00',
    end_time: '16:30',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000058',
    email: 'sim.neha.patwardhan@campusconnect.vit.edu',
    full_name: 'Neha Patwardhan',
    department: 'Computer Engineering',
    is_driver: false,
    home_lat: 18.4642,
    home_lng: 73.8575,
    home_label: 'Balaji Nagar, Dhankawadi',
    heading: 95,
    start_time: '08:30',
    end_time: '17:00',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000059',
    email: 'sim.siddharth.iyer@campusconnect.vit.edu',
    full_name: 'Siddharth Iyer',
    department: 'Information Technology',
    is_driver: false,
    home_lat: 18.4945,
    home_lng: 73.8615,
    home_label: 'Mukund Nagar, Swargate',
    heading: 170,
    start_time: '08:30',
    end_time: '17:00',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000060',
    email: 'sim.tanvi.bapat@campusconnect.vit.edu',
    full_name: 'Tanvi Bapat',
    department: 'Artificial Intelligence & Data Science',
    is_driver: false,
    home_lat: 18.4860,
    home_lng: 73.8490,
    home_label: 'Sahakarnagar Phase 2',
    heading: 140,
    start_time: '08:45',
    end_time: '17:30',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000061',
    email: 'sim.omkar.pawar@campusconnect.vit.edu',
    full_name: 'Omkar Pawar',
    department: 'Mechanical Engineering',
    is_driver: false,
    home_lat: 18.4962,
    home_lng: 73.8505,
    home_label: 'Mitra Mandal Chowk, Parvati',
    heading: 155,
    start_time: '08:15',
    end_time: '16:45',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000062',
    email: 'sim.ananya.kulkarni@campusconnect.vit.edu',
    full_name: 'Ananya Kulkarni',
    department: 'Computer Engineering',
    is_driver: false,
    home_lat: 18.4848,
    home_lng: 73.8355,
    home_label: 'Navshya Maruti, Sinhagad Rd',
    heading: 120,
    start_time: '08:30',
    end_time: '17:00',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000063',
    email: 'sim.pranav.joshi@campusconnect.vit.edu',
    full_name: 'Pranav Joshi',
    department: 'Electronics & Telecom',
    is_driver: false,
    home_lat: 18.4902,
    home_lng: 73.8215,
    home_label: 'Hingne Khurd, Karve Nagar',
    heading: 125,
    start_time: '08:30',
    end_time: '17:00',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000064',
    email: 'sim.riya.chavan@campusconnect.vit.edu',
    full_name: 'Riya Chavan',
    department: 'Chemical Engineering',
    is_driver: false,
    home_lat: 18.5045,
    home_lng: 73.8165,
    home_label: 'Ideal Colony, Kothrud',
    heading: 130,
    start_time: '09:00',
    end_time: '17:30',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000065',
    email: 'sim.arjun.phadke@campusconnect.vit.edu',
    full_name: 'Arjun Phadke',
    department: 'Information Technology',
    is_driver: false,
    home_lat: 18.5198,
    home_lng: 73.8415,
    home_label: 'Deccan Gymkhana (FC Road)',
    heading: 155,
    start_time: '08:30',
    end_time: '17:00',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000066',
    email: 'sim.diya.sawant@campusconnect.vit.edu',
    full_name: 'Diya Sawant',
    department: 'Computer Engineering',
    is_driver: false,
    home_lat: 18.4895,
    home_lng: 73.8965,
    home_label: 'SRPF Gate, Wanowrie',
    heading: 225,
    start_time: '08:30',
    end_time: '17:00',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000067',
    email: 'sim.harshvardhan.kale@campusconnect.vit.edu',
    full_name: 'Harshvardhan Kale',
    department: 'Mechanical Engineering',
    is_driver: false,
    home_lat: 18.5042,
    home_lng: 73.9012,
    home_label: 'Fatima Nagar Junction',
    heading: 215,
    start_time: '08:15',
    end_time: '17:00',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000068',
    email: 'sim.ishita.bhosale@campusconnect.vit.edu',
    full_name: 'Ishita Bhosale',
    department: 'Artificial Intelligence & Data Science',
    is_driver: true,
    home_lat: 18.5112,
    home_lng: 73.9275,
    home_label: 'Magarpatta South Gate, Hadapsar',
    heading: 230,
    start_time: '08:30',
    end_time: '17:00',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000069',
    email: 'sim.kunal.wagh@campusconnect.vit.edu',
    full_name: 'Kunal Wagh',
    department: 'Electronics & Telecom',
    is_driver: false,
    home_lat: 18.5965,
    home_lng: 73.7185,
    home_label: 'Hinjewadi Phase 2 Tech Park',
    heading: 135,
    start_time: '08:30',
    end_time: '17:00',
    is_simulated: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000070',
    email: 'sim.zoya.khan@campusconnect.vit.edu',
    full_name: 'Zoya Khan',
    department: 'Computer Engineering',
    is_driver: false,
    home_lat: 18.5720,
    home_lng: 73.7760,
    home_label: 'Balewadi High Street, Baner',
    heading: 145,
    start_time: '08:30',
    end_time: '17:00',
    is_simulated: true,
  },
];

export function getSimulatedLiveLocations(timestamp = new Date().toISOString()) {
  return SIMULATED_PUNE_COMMUTERS.map((c) => ({
    user_id: c.id,
    lat: c.home_lat,
    lng: c.home_lng,
    heading: c.heading,
    updated_at: timestamp,
    is_simulated: true,
    profile: {
      full_name: c.full_name,
      department: c.department,
      is_driver: c.is_driver,
      home_label: c.home_label,
    },
  }));
}

export interface SimulatedPoolRecord {
  id: string;
  driver_id: string;
  status: 'open';
  departure_offset_min: number;
  seats_available: number;
  is_simulated: true;
  driver: {
    id: string;
    full_name: string;
    email: string;
    department: string;
    home_label: string;
    home_lat: number;
    home_lng: number;
  };
  vehicle: {
    model: string;
    reg_number: string;
    seats: number;
    fuel_efficiency_kmpl: number;
    fuel_type: 'petrol' | 'diesel' | 'ev' | 'cng';
  };
  waypoints: Array<{
    stop_order: number;
    label: string;
    lat: number;
    lng: number;
  }>;
}

export const SIMULATED_OPEN_POOLS: SimulatedPoolRecord[] = [
  {
    id: '20000000-0000-0000-0000-000000000001',
    driver_id: '00000000-0000-0000-0000-000000000008',
    status: 'open',
    departure_offset_min: 35,
    seats_available: 2,
    is_simulated: true,
    driver: {
      id: '00000000-0000-0000-0000-000000000008',
      full_name: 'Kothrud Scholar 8',
      email: 'kothrud.user8@campusconnect.vit.edu',
      department: 'Information Technology',
      home_label: 'Paud Road, Kothrud',
      home_lat: 18.5074,
      home_lng: 73.8077,
    },
    vehicle: { model: 'Hyundai i20', reg_number: 'MH 12 KT 2008', seats: 4, fuel_efficiency_kmpl: 16, fuel_type: 'petrol' },
    waypoints: [
      { stop_order: 1, label: 'Paud Road Depot, Kothrud', lat: 18.5074, lng: 73.8077 },
      { stop_order: 2, label: 'Karve Statue Stop, Karve Nagar', lat: 18.4960, lng: 73.8185 },
      { stop_order: 3, label: 'Bibwewadi Cross', lat: 18.4720, lng: 73.8580 },
      { stop_order: 4, label: 'VIT Pune Gate 1 (Kondhwa)', lat: 18.4636, lng: 73.8682 },
    ],
  },
  {
    id: '20000000-0000-0000-0000-000000000002',
    driver_id: '00000000-0000-0000-0000-000000000057',
    status: 'open',
    departure_offset_min: 25,
    seats_available: 3,
    is_simulated: true,
    driver: {
      id: '00000000-0000-0000-0000-000000000057',
      full_name: 'Karan Gokhale',
      email: 'sim.karan.gokhale@campusconnect.vit.edu',
      department: 'Civil Engineering',
      home_label: 'Katraj Chowk, Satara Road',
      home_lat: 18.4480,
      home_lng: 73.8588,
    },
    vehicle: { model: 'Tata Punch CNG', reg_number: 'MH 12 KJ 4102', seats: 4, fuel_efficiency_kmpl: 24, fuel_type: 'cng' },
    waypoints: [
      { stop_order: 1, label: 'Katraj Dairy Chowk', lat: 18.4480, lng: 73.8588 },
      { stop_order: 2, label: 'Bharati Vidyapeeth Gate', lat: 18.4575, lng: 73.8512 },
      { stop_order: 3, label: 'Kondhwa Budruk Bypass', lat: 18.4565, lng: 73.8725 },
      { stop_order: 4, label: 'VIT Pune Kondhwa Gate', lat: 18.4636, lng: 73.8682 },
    ],
  },
  {
    id: '20000000-0000-0000-0000-000000000003',
    driver_id: '00000000-0000-0000-0000-000000000002',
    status: 'open',
    departure_offset_min: 20,
    seats_available: 3,
    is_simulated: true,
    driver: {
      id: '00000000-0000-0000-0000-000000000002',
      full_name: 'Kondhwa Peer 2',
      email: 'kondhwa.user2@campusconnect.vit.edu',
      department: 'Computer Engineering',
      home_label: 'Kondhwa Budruk / NIBM',
      home_lat: 18.4540,
      home_lng: 73.8820,
    },
    vehicle: { model: 'Maruti Suzuki Swift', reg_number: 'MH 12 KN 1002', seats: 4, fuel_efficiency_kmpl: 18.5, fuel_type: 'petrol' },
    waypoints: [
      { stop_order: 1, label: 'ISKCON Temple, Kondhwa Budruk', lat: 18.4545, lng: 73.8810 },
      { stop_order: 2, label: 'Khadi Machine Chowk, Kondhwa', lat: 18.4576, lng: 73.8732 },
      { stop_order: 3, label: 'VIT Pune Main Gate', lat: 18.4636, lng: 73.8682 },
    ],
  },
  {
    id: '20000000-0000-0000-0000-000000000004',
    driver_id: '00000000-0000-0000-0000-000000000005',
    status: 'open',
    departure_offset_min: 30,
    seats_available: 2,
    is_simulated: true,
    driver: {
      id: '00000000-0000-0000-0000-000000000005',
      full_name: 'Kondhwa Peer 5',
      email: 'kondhwa.user5@campusconnect.vit.edu',
      department: 'Mechanical Engineering',
      home_label: 'Bibwewadi / Lake Town',
      home_lat: 18.4785,
      home_lng: 73.8595,
    },
    vehicle: { model: 'Maruti Swift Dzire', reg_number: 'MH 12 KN 1005', seats: 4, fuel_efficiency_kmpl: 19, fuel_type: 'cng' },
    waypoints: [
      { stop_order: 1, label: 'Market Yard Bus Stand, Bibwewadi', lat: 18.4840, lng: 73.8620 },
      { stop_order: 2, label: 'Sukhsagar Nagar, Bibwewadi', lat: 18.4712, lng: 73.8602 },
      { stop_order: 3, label: 'Upper Depot, Bibwewadi', lat: 18.4660, lng: 73.8645 },
      { stop_order: 4, label: 'VIT Pune Upper Gate', lat: 18.4636, lng: 73.8682 },
    ],
  },
  {
    id: '20000000-0000-0000-0000-000000000005',
    driver_id: '00000000-0000-0000-0000-000000000011',
    status: 'open',
    departure_offset_min: 50,
    seats_available: 3,
    is_simulated: true,
    driver: {
      id: '00000000-0000-0000-0000-000000000011',
      full_name: 'Kothrud Scholar 11',
      email: 'kothrud.user11@campusconnect.vit.edu',
      department: 'Information Technology',
      home_label: 'Karve Nagar / Dandekar Bridge',
      home_lat: 18.4905,
      home_lng: 73.8220,
    },
    vehicle: { model: 'Honda Amaze', reg_number: 'MH 12 KT 2011', seats: 4, fuel_efficiency_kmpl: 17.5, fuel_type: 'petrol' },
    waypoints: [
      { stop_order: 1, label: 'Hingne Home Colony, Karve Nagar', lat: 18.4905, lng: 73.8220 },
      { stop_order: 2, label: 'Rajaram Bridge, Sinhagad Rd', lat: 18.4875, lng: 73.8340 },
      { stop_order: 3, label: 'Swargate Seven Loves Chowk', lat: 18.4965, lng: 73.8625 },
      { stop_order: 4, label: 'VIT Pune Main Gate', lat: 18.4636, lng: 73.8682 },
    ],
  },
  {
    id: '20000000-0000-0000-0000-000000000006',
    driver_id: '00000000-0000-0000-0000-000000000068',
    status: 'open',
    departure_offset_min: 55,
    seats_available: 3,
    is_simulated: true,
    driver: {
      id: '00000000-0000-0000-0000-000000000068',
      full_name: 'Ishita Bhosale',
      email: 'sim.ishita.bhosale@campusconnect.vit.edu',
      department: 'Artificial Intelligence & Data Science',
      home_label: 'Magarpatta South Gate, Hadapsar',
      home_lat: 18.5112,
      home_lng: 73.9275,
    },
    vehicle: { model: 'Tata Nexon EV', reg_number: 'MH 12 HD 6822', seats: 4, fuel_efficiency_kmpl: 30, fuel_type: 'ev' },
    waypoints: [
      { stop_order: 1, label: 'Magarpatta City, Hadapsar', lat: 18.5112, lng: 73.9275 },
      { stop_order: 2, label: 'Fatima Nagar Chowk', lat: 18.5042, lng: 73.9012 },
      { stop_order: 3, label: 'SRPF Gate, Wanowrie', lat: 18.4895, lng: 73.8965 },
      { stop_order: 4, label: 'VIT Pune Kondhwa Gate', lat: 18.4636, lng: 73.8682 },
    ],
  },
  {
    id: '20000000-0000-0000-0000-000000000007',
    driver_id: '00000000-0000-0000-0000-000000000026',
    status: 'open',
    departure_offset_min: 40,
    seats_available: 2,
    is_simulated: true,
    driver: {
      id: '00000000-0000-0000-0000-000000000026',
      full_name: 'Magarpatta Scholar 26',
      email: 'hadapsar.user26@campusconnect.vit.edu',
      department: 'Mechanical Engineering',
      home_label: 'Wanowrie / NIBM Road',
      home_lat: 18.4945,
      home_lng: 73.9015,
    },
    vehicle: { model: 'Toyota Glanza', reg_number: 'MH 12 HD 8831', seats: 4, fuel_efficiency_kmpl: 18, fuel_type: 'petrol' },
    waypoints: [
      { stop_order: 1, label: 'Hadapsar Gadital', lat: 18.5015, lng: 73.9255 },
      { stop_order: 2, label: 'Sacred Heart Town, Wanowrie', lat: 18.4875, lng: 73.8960 },
      { stop_order: 3, label: 'NIBM Road Corner, Kondhwa', lat: 18.4720, lng: 73.8840 },
      { stop_order: 4, label: 'VIT Pune Upper Gate', lat: 18.4636, lng: 73.8682 },
    ],
  },
  {
    id: '20000000-0000-0000-0000-000000000008',
    driver_id: '00000000-0000-0000-0000-000000000014',
    status: 'open',
    departure_offset_min: 75,
    seats_available: 3,
    is_simulated: true,
    driver: {
      id: '00000000-0000-0000-0000-000000000014',
      full_name: 'Hinjewadi Techie 14',
      email: 'hinjewadi.user14@campusconnect.vit.edu',
      department: 'Electronics & Telecom',
      home_label: 'Phase 1, Hinjewadi',
      home_lat: 18.5913,
      home_lng: 73.7389,
    },
    vehicle: { model: 'Honda City', reg_number: 'MH 14 HJ 4400', seats: 4, fuel_efficiency_kmpl: 15.2, fuel_type: 'petrol' },
    waypoints: [
      { stop_order: 1, label: 'Hinjewadi Phase 1 Chowk', lat: 18.5913, lng: 73.7389 },
      { stop_order: 2, label: 'Aundh University Circle', lat: 18.5520, lng: 73.8220 },
      { stop_order: 3, label: 'Swargate Junction', lat: 18.5018, lng: 73.8586 },
      { stop_order: 4, label: 'VIT Pune Main Gate', lat: 18.4636, lng: 73.8682 },
    ],
  },
  {
    id: '20000000-0000-0000-0000-000000000009',
    driver_id: '00000000-0000-0000-0000-000000000032',
    status: 'open',
    departure_offset_min: 65,
    seats_available: 3,
    is_simulated: true,
    driver: {
      id: '00000000-0000-0000-0000-000000000032',
      full_name: 'Baner Commuter 32',
      email: 'baner.user32@campusconnect.vit.edu',
      department: 'Civil Engineering',
      home_label: 'High Street, Baner',
      home_lat: 18.5590,
      home_lng: 73.7868,
    },
    vehicle: { model: 'Tata Tiago EV', reg_number: 'MH 14 BN 9912', seats: 4, fuel_efficiency_kmpl: 28, fuel_type: 'ev' },
    waypoints: [
      { stop_order: 1, label: 'Baner High Street', lat: 18.5590, lng: 73.7868 },
      { stop_order: 2, label: 'Bavdhan / Kothrud Chandni Chowk', lat: 18.5075, lng: 73.7795 },
      { stop_order: 3, label: 'Katraj Bypass, Satara Rd', lat: 18.4495, lng: 73.8540 },
      { stop_order: 4, label: 'VIT Pune Kondhwa Gate', lat: 18.4636, lng: 73.8682 },
    ],
  },
  {
    id: '20000000-0000-0000-0000-000000000010',
    driver_id: '00000000-0000-0000-0000-000000000020',
    status: 'open',
    departure_offset_min: 80,
    seats_available: 2,
    is_simulated: true,
    driver: {
      id: '00000000-0000-0000-0000-000000000020',
      full_name: 'Kharadi Resident 20',
      email: 'kharadi.user20@campusconnect.vit.edu',
      department: 'Artificial Intelligence & Data Science',
      home_label: 'EON IT Park, Kharadi',
      home_lat: 18.5515,
      home_lng: 73.9348,
    },
    vehicle: { model: 'Maruti Baleno', reg_number: 'MH 12 KH 7720', seats: 4, fuel_efficiency_kmpl: 19, fuel_type: 'cng' },
    waypoints: [
      { stop_order: 1, label: 'EON Free Zone, Kharadi', lat: 18.5515, lng: 73.9348 },
      { stop_order: 2, label: 'Magarpatta Corner, Hadapsar', lat: 18.5140, lng: 73.9280 },
      { stop_order: 3, label: 'Lullanagar Junction, Kondhwa', lat: 18.4810, lng: 73.8845 },
      { stop_order: 4, label: 'VIT Pune Main Gate', lat: 18.4636, lng: 73.8682 },
    ],
  },
  {
    id: '20000000-0000-0000-0000-000000000011',
    driver_id: '00000000-0000-0000-0000-000000000038',
    status: 'open',
    departure_offset_min: 70,
    seats_available: 2,
    is_simulated: true,
    driver: {
      id: '00000000-0000-0000-0000-000000000038',
      full_name: 'Viman Nagar Scholar 38',
      email: 'vimannagar.user38@campusconnect.vit.edu',
      department: 'Computer Engineering',
      home_label: 'Symbiosis Road, Viman Nagar',
      home_lat: 18.5679,
      home_lng: 73.9143,
    },
    vehicle: { model: 'Kia Sonet', reg_number: 'MH 12 VN 5530', seats: 4, fuel_efficiency_kmpl: 15, fuel_type: 'diesel' },
    waypoints: [
      { stop_order: 1, label: 'Symbiosis Stop, Viman Nagar', lat: 18.5679, lng: 73.9143 },
      { stop_order: 2, label: 'MG Road Camp, Pulgate', lat: 18.5085, lng: 73.8805 },
      { stop_order: 3, label: 'Padmavati, Satara Road', lat: 18.4810, lng: 73.8548 },
      { stop_order: 4, label: 'VIT Pune Upper Gate', lat: 18.4636, lng: 73.8682 },
    ],
  },
];

/**
 * Computes total route distance (km) and Hare-Niemeyer DP cost-split estimates for any pool
 */
export function attachPoolCostEstimates<
  T extends {
    seats_available: number;
    waypoints?: Array<{ lat: number; lng: number }>;
  }
>(pool: T) {
  const wps = pool.waypoints || [];
  let routeKm = 0;
  for (let i = 0; i < wps.length - 1; i++) {
    routeKm += haversineDistanceKm(wps[i].lat, wps[i].lng, wps[i + 1].lat, wps[i + 1].lng);
  }
  const roundedRouteKm = Number(routeKm.toFixed(2));
  const totalCostInr = Math.max(40, Math.round(roundedRouteKm * 10));
  const seatCount = Math.max(1, Math.min(4, pool.seats_available || 2));

  const mockRiders = Array.from({ length: seatCount }, (_, idx) => ({
    rider_id: `est_${idx + 1}`,
    name: `Seat ${idx + 1}`,
    detour_km: Number((0.4 + idx * 0.25).toFixed(2)),
    pickup_order: idx + 1,
    trips_per_week: 5,
  }));

  const dp = allocateFairCost({
    totalCostInr,
    riders: mockRiders,
    driverAbsorptionPct: 15,
  });

  const firstShare = dp.shares[0]?.share_inr ?? Math.round((totalCostInr * 0.85) / seatCount);

  return {
    ...pool,
    route_distance_km: roundedRouteKm,
    estimated_total_cost_inr: totalCostInr,
    estimated_rider_share_inr: firstShare,
    dp_rounding_verified: dp.rounding_verified,
  };
}

export function getSimulatedOpenPools() {
  return SIMULATED_OPEN_POOLS.map((p) =>
    attachPoolCostEstimates({
      ...p,
      departure_time: new Date(Date.now() + p.departure_offset_min * 60000).toISOString(),
      members: [],
    })
  );
}

