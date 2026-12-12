import {
  LayoutDashboard,
  Users,
  Award,
  GraduationCap,
  Coins,
  Share2,
  ClipboardCheck,
  CalendarCheck,
  FileBarChart2,
  BarChart3,
  Settings,
  UserCircle,
} from "lucide-react";

export const SIDEBAR_SECTIONS = [
  {
    title: "Main",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Students", href: "/students", icon: Users },
      { label: "Certifications", href: "/certifications", icon: Award },
      { label: "Programs & Semesters", href: "/programs", icon: GraduationCap },
    ],
  },
  {
    title: "Rewards Management",
    items: [
      { label: "Points Management", href: "/points", icon: Coins },
      { label: "Referral Management", href: "/referrals", icon: Share2 },
      { label: "Tasks", href: "/tasks", icon: ClipboardCheck },
    ],
  },
  {
    title: "Attendance",
    items: [
      { label: "Attendance Management", href: "/attendance", icon: CalendarCheck },
      { label: "Attendance Reports", href: "/attendance/reports", icon: FileBarChart2 },
    ],
  },
  {
    title: "System",
    items: [
      { label: "Reports", href: "/reports", icon: BarChart3 },
      { label: "Settings", href: "/settings", icon: Settings },
      { label: "Admin Profile", href: "/profile", icon: UserCircle },
    ],
  },
];
