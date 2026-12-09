import {
  LayoutDashboard,
  Users,
  BookOpen,
  ShoppingBag,
  Coins,
  Gift,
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
      { label: "Courses", href: "/courses", icon: BookOpen },
      { label: "Course Purchases", href: "/purchases", icon: ShoppingBag },
    ],
  },
  {
    title: "Rewards Management",
    items: [
      { label: "Points Management", href: "/points", icon: Coins },
      { label: "Rewards & Prizes", href: "/rewards", icon: Gift },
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
