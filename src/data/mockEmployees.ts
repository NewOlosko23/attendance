import type { Employee } from '../types/attendance';

export const initialEmployees: Employee[] = [
  // Front Office (6) — 24h Reception & Night Audit
  { id: 'emp-01', fullName: 'James Otieno', devicePin: '1001', departmentId: 'dept-fo', shiftId: 'shift-day', jobTitle: 'Front Desk Supervisor', phone: '+254 712 104 201', status: 'ACTIVE', hiredAt: '2023-03-14' },
  { id: 'emp-02', fullName: 'Sarah Achieng', devicePin: '1002', departmentId: 'dept-fo', shiftId: 'shift-day', jobTitle: 'Receptionist', phone: '+254 722 318 409', status: 'ACTIVE', hiredAt: '2024-01-08' },
  { id: 'emp-03', fullName: 'Brian Kipchoge', devicePin: '1003', departmentId: 'dept-fo', shiftId: 'shift-night', jobTitle: 'Evening & Night Guest Relations', phone: '+254 710 492 118', status: 'ACTIVE', hiredAt: '2024-05-20' },
  { id: 'emp-04', fullName: 'Lydia Wangari', devicePin: '1004', departmentId: 'dept-fo', shiftId: 'shift-day', jobTitle: 'Concierge', phone: '+254 733 619 204', status: 'ACTIVE', hiredAt: '2023-09-11' },
  { id: 'emp-05', fullName: 'Kevin Njoroge', devicePin: '1005', departmentId: 'dept-fo', shiftId: 'shift-night', jobTitle: 'Night Auditor', phone: '+254 720 841 552', status: 'ACTIVE', hiredAt: '2024-02-19' },
  { id: 'emp-06', fullName: 'Esther Nyambura', devicePin: '1006', departmentId: 'dept-fo', shiftId: 'shift-day', jobTitle: 'Reservations Clerk', phone: '+254 718 220 913', status: 'ACTIVE', hiredAt: '2025-01-10' },

  // Housekeeping (8)
  { id: 'emp-07', fullName: 'Mary Wanjiku', devicePin: '1007', departmentId: 'dept-hk', shiftId: 'shift-day', jobTitle: 'Floor Housekeeper', phone: '+254 711 430 882', status: 'ACTIVE', hiredAt: '2022-11-03' },
  { id: 'emp-08', fullName: 'Mercy Chepkoech', devicePin: '1008', departmentId: 'dept-hk', shiftId: 'shift-day', jobTitle: 'Room Attendant', phone: '+254 724 551 774', status: 'ACTIVE', hiredAt: '2023-06-15' },
  { id: 'emp-09', fullName: 'Christine Akinyi', devicePin: '1009', departmentId: 'dept-hk', shiftId: 'shift-day', jobTitle: 'Room Attendant', phone: '+254 715 902 641', status: 'ACTIVE', hiredAt: '2024-03-22' },
  { id: 'emp-10', fullName: 'Jane Wambui', devicePin: '1010', departmentId: 'dept-hk', shiftId: 'shift-day', jobTitle: 'Laundry Attendant', phone: '+254 729 114 390', status: 'ACTIVE', hiredAt: '2023-08-01' },
  { id: 'emp-11', fullName: 'Pauline Moraa', devicePin: '1011', departmentId: 'dept-hk', shiftId: 'shift-day', jobTitle: 'Room Attendant', phone: '+254 713 778 205', status: 'ACTIVE', hiredAt: '2024-07-12' },
  { id: 'emp-12', fullName: 'Dorcas Mutheu', devicePin: '1012', departmentId: 'dept-hk', shiftId: 'shift-night', jobTitle: 'Night Turndown & Linen Attendant', phone: '+254 726 305 119', status: 'ACTIVE', hiredAt: '2024-09-05' },
  { id: 'emp-13', fullName: 'Lucy Wairimu', devicePin: '1013', departmentId: 'dept-hk', shiftId: 'shift-day', jobTitle: 'Public Area Cleaner', phone: '+254 719 641 008', status: 'ACTIVE', hiredAt: '2025-02-14' },
  { id: 'emp-14', fullName: 'Agnes Nekesa', devicePin: '1014', departmentId: 'dept-hk', shiftId: 'shift-day', jobTitle: 'Linen Room Clerk', phone: '+254 701 882 340', status: 'INACTIVE', hiredAt: '2022-04-18' },

  // Kitchen (7) — 24h Culinary & Room Service Prep
  { id: 'emp-15', fullName: 'David Kamau', devicePin: '1015', departmentId: 'dept-kt', shiftId: 'shift-day', jobTitle: 'Sous Chef', phone: '+254 721 903 114', status: 'ACTIVE', hiredAt: '2022-09-20' },
  { id: 'emp-16', fullName: 'Johnstone Onyango', devicePin: '1016', departmentId: 'dept-kt', shiftId: 'shift-day', jobTitle: 'Line Cook', phone: '+254 714 256 783', status: 'ACTIVE', hiredAt: '2023-05-09' },
  { id: 'emp-17', fullName: 'Rosemary Wanza', devicePin: '1017', departmentId: 'dept-kt', shiftId: 'shift-day', jobTitle: 'Pastry Chef', phone: '+254 723 410 992', status: 'ACTIVE', hiredAt: '2023-11-18' },
  { id: 'emp-18', fullName: 'Francis Kiplagat', devicePin: '1018', departmentId: 'dept-kt', shiftId: 'shift-night', jobTitle: 'Night Grill & Room Service Chef', phone: '+254 716 582 401', status: 'ACTIVE', hiredAt: '2024-04-02' },
  { id: 'emp-19', fullName: 'Annastacia Mwende', devicePin: '1019', departmentId: 'dept-kt', shiftId: 'shift-day', jobTitle: 'Cold Kitchen Cook', phone: '+254 728 730 144', status: 'ACTIVE', hiredAt: '2024-08-19' },
  { id: 'emp-20', fullName: 'Benson Ochieng', devicePin: '1020', departmentId: 'dept-kt', shiftId: 'shift-night', jobTitle: 'Night Kitchen Steward', phone: '+254 717 319 662', status: 'ACTIVE', hiredAt: '2025-01-27' },
  { id: 'emp-21', fullName: 'Victor Mutua', devicePin: '1021', departmentId: 'dept-kt', shiftId: 'shift-day', jobTitle: 'Stewarding Lead', phone: '+254 705 442 819', status: 'ACTIVE', hiredAt: '2023-02-11' },

  // Food & Beverage (7)
  { id: 'emp-22', fullName: 'Faith Chebet', devicePin: '1022', departmentId: 'dept-fb', shiftId: 'shift-day', jobTitle: 'Restaurant Captain', phone: '+254 725 604 318', status: 'ACTIVE', hiredAt: '2023-04-03' },
  { id: 'emp-23', fullName: 'Dennis Karanja', devicePin: '1023', departmentId: 'dept-fb', shiftId: 'shift-day', jobTitle: 'Barista & Breakfast Server', phone: '+254 712 895 402', status: 'ACTIVE', hiredAt: '2024-01-16' },
  { id: 'emp-24', fullName: 'Sharon Adhiambo', devicePin: '1024', departmentId: 'dept-fb', shiftId: 'shift-day', jobTitle: 'Waitress', phone: '+254 722 710 538', status: 'ACTIVE', hiredAt: '2024-06-08' },
  { id: 'emp-25', fullName: 'Collins Kiprono', devicePin: '1025', departmentId: 'dept-fb', shiftId: 'shift-night', jobTitle: 'Night Lounge Bartender', phone: '+254 711 940 227', status: 'ACTIVE', hiredAt: '2023-10-14' },
  { id: 'emp-26', fullName: 'Miriam Kendi', devicePin: '1026', departmentId: 'dept-fb', shiftId: 'shift-night', jobTitle: 'Night Room Service Server', phone: '+254 734 218 690', status: 'ACTIVE', hiredAt: '2024-11-04' },
  { id: 'emp-27', fullName: 'Kennedy Wafula', devicePin: '1027', departmentId: 'dept-fb', shiftId: 'shift-day', jobTitle: 'Room Service Runner', phone: '+254 727 503 119', status: 'ACTIVE', hiredAt: '2025-03-01' },
  { id: 'emp-28', fullName: 'Brenda Makena', devicePin: '1028', departmentId: 'dept-fb', shiftId: 'shift-night', jobTitle: 'Evening Hostess', phone: '+254 718 331 945', status: 'INACTIVE', hiredAt: '2023-07-22' },

  // Security (5) — 24h Continuous Patrol
  { id: 'emp-29', fullName: 'Peter Mwangi', devicePin: '1029', departmentId: 'dept-sc', shiftId: 'shift-day', jobTitle: 'Chief Security Officer', phone: '+254 720 112 874', status: 'ACTIVE', hiredAt: '2021-08-12' },
  { id: 'emp-30', fullName: 'Daniel Kiprop', devicePin: '1030', departmentId: 'dept-sc', shiftId: 'shift-night', jobTitle: 'Night Security Guard', phone: '+254 713 449 520', status: 'ACTIVE', hiredAt: '2023-01-30' },
  { id: 'emp-31', fullName: 'Geoffrey Barasa', devicePin: '1031', departmentId: 'dept-sc', shiftId: 'shift-night', jobTitle: 'Gate Control Officer', phone: '+254 724 880 311', status: 'ACTIVE', hiredAt: '2024-02-05' },
  { id: 'emp-32', fullName: 'Simon Ndungu', devicePin: '1032', departmentId: 'dept-sc', shiftId: 'shift-day', jobTitle: 'Lobby Security Officer', phone: '+254 715 204 776', status: 'ACTIVE', hiredAt: '2024-05-11' },
  { id: 'emp-33', fullName: 'Isaac Rotich', devicePin: '1033', departmentId: 'dept-sc', shiftId: 'shift-night', jobTitle: 'Night CCTV & Access Officer', phone: '+254 729 663 018', status: 'ACTIVE', hiredAt: '2024-10-09' },

  // Maintenance (4)
  { id: 'emp-34', fullName: 'Samuel Odhiambo', devicePin: '1034', departmentId: 'dept-mt', shiftId: 'shift-day', jobTitle: 'Maintenance Supervisor', phone: '+254 721 309 448', status: 'ACTIVE', hiredAt: '2022-03-15' },
  { id: 'emp-35', fullName: 'Patrick Maina', devicePin: '1035', departmentId: 'dept-mt', shiftId: 'shift-day', jobTitle: 'HVAC Technician', phone: '+254 710 784 229', status: 'ACTIVE', hiredAt: '2023-09-01' },
  { id: 'emp-36', fullName: 'Martin Musyoka', devicePin: '1036', departmentId: 'dept-mt', shiftId: 'shift-night', jobTitle: 'Night Boiler & Standby Tech', phone: '+254 726 914 553', status: 'ACTIVE', hiredAt: '2024-04-17' },
  { id: 'emp-37', fullName: 'George Gacheru', devicePin: '1037', departmentId: 'dept-mt', shiftId: null, jobTitle: 'Relief Electrician', phone: '+254 719 520 884', status: 'ACTIVE', hiredAt: '2025-04-01' },

  // Administration (3)
  { id: 'emp-38', fullName: 'Grace Muthoni', devicePin: '1038', departmentId: 'dept-ad', shiftId: 'shift-day', jobTitle: 'HR & Operations Administrator', phone: '+254 722 119 400', status: 'ACTIVE', hiredAt: '2021-11-01' },
  { id: 'emp-39', fullName: 'Beatrice Njeri', devicePin: '1039', departmentId: 'dept-ad', shiftId: 'shift-day', jobTitle: 'Accounts & Procurement Officer', phone: '+254 733 482 195', status: 'ACTIVE', hiredAt: '2023-06-05' },
  { id: 'emp-40', fullName: 'Stephen Macharia', devicePin: '1040', departmentId: 'dept-ad', shiftId: 'shift-day', jobTitle: 'IT & Systems Coordinator', phone: '+254 714 908 322', status: 'ACTIVE', hiredAt: '2024-01-22' },
];
