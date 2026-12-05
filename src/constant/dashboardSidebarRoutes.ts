import ActivityIcon from "@/components/atoms/icons/ActivityIcon";
import ClipboardIcon from "@/components/atoms/icons/ClipboardIcon";
import DashboardIcon from "@/components/atoms/icons/DashboardIcon";
import DocumentIcon from "@/components/atoms/icons/DocumentIcon";
import NotebookIcon from "@/components/atoms/icons/NotebookIcon";
import NotificationIcon from "@/components/atoms/icons/NotificationIcon";
import ProfileIcon from "@/components/atoms/icons/ProfileIcon";
import TrendUpIcon from "@/components/atoms/icons/TrendUpIcon";
import ThreeUserGroupIcon from "@/components/atoms/icons/ThreeUserGroupIcon";
import SystemReachIcon from "@/components/atoms/icons/SystemReachIcon";
import type { UserRole } from "@/types/auth";

export type DashboardSidebarRouteKey =
  | "dashboard"
  | "lad"
  | "profil"
  | "tka"
  | "manage-material"
  | "manage-diagnostics"
  | "manage-remedial"
  | "manage-tka"
  | "notifications"
  | "profile"
  | "learning analytics"
  | "class list"
  | "material management"
  | "test management"
  | "manage-users"
  | "manage-schools"
  | "jangkauan-sistem";

export interface IDashboardSidebarRouteItem {
  key: DashboardSidebarRouteKey;
  label: string;
  href: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  badgeCount?: number;
  subMenu?: { name: string; url: string }[];
}

interface DashboardSidebarRouteOptions {
  notificationBadgeCount?: number;
}

const notificationPathByRole: Record<UserRole, string> = {
  admin: "/admin/dashboard/notifikasi",
  teacher: "/teacher/dashboard/notifikasi",
  student: "/student/dashboard/notifikasi",
  parent: "/parent/dashboard/notifikasi",
  counselor: "/teacher/dashboard/notifikasi",
};

const studentDashboardSidebarRoutes: IDashboardSidebarRouteItem[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    href: "/student/dashboard",
    icon: DashboardIcon,
  },
  {
    key: "tka",
    label: "TKA",
    href: "/student/dashboard/tka",
    icon: ClipboardIcon,
  },
  {
    key: "notifications",
    label: "Notifikasi",
    href: notificationPathByRole.student,
    icon: NotificationIcon,
  },
  {
    key: "profil",
    label: "Profil",
    href: "/student/dashboard/profil",
    icon: ProfileIcon,
  },
];

const teacherDashboardSidebarInitRoutes: IDashboardSidebarRouteItem[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    href: "/teacher/dashboard",
    icon: DashboardIcon,
  },
  {
    key: "manage-material",
    label: "Kelola Materi",
    href: "/teacher/dashboard/manage-material",
    icon: NotebookIcon,
  },
  {
    key: "manage-diagnostics",
    label: "Kelola Diagnostik",
    href: "/teacher/dashboard/manage-diagnostics",
    icon: DocumentIcon,
  },
  {
    key: "manage-remedial",
    label: "Kelola Remedial",
    href: "/teacher/dashboard/manage-remedial",
    icon: DocumentIcon,
  },
  {
    key: "manage-tka",
    label: "Kelola TKA",
    href: "/teacher/dashboard/manage-tka",
    icon: ClipboardIcon,
  },
  {
    key: "class list",
    label: "Kelola Kelas",
    href: "/teacher/dashboard/class-list",
    icon: DocumentIcon,
  },
  {
    key: "notifications",
    label: "Notifikasi",
    href: notificationPathByRole.teacher,
    icon: NotificationIcon,
  },

  {
    key: "profile",
    label: "My Profile",
    href: "/teacher/dashboard/profil",
    icon: ProfileIcon,
  },
];

const adminDashboardSidebarInitRoutes: IDashboardSidebarRouteItem[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    href: "/admin/dashboard",
    icon: DashboardIcon,
  },

  {
    key: "notifications",
    label: "Notifikasi",
    href: notificationPathByRole.admin,
    icon: NotificationIcon,
  },
  {
    key: "class list",
    label: "Manajemen Kelas",
    href: "/admin/dashboard/class-list",
    icon: ActivityIcon,
  },
  {
    key: "manage-users",
    label: "Manajemen User",
    href: "/admin/dashboard/manage-users",
    icon: ThreeUserGroupIcon,
    subMenu: [
      { name: "Siswa", url: "/admin/dashboard/manage-users/student" },
      { name: "Guru", url: "/admin/dashboard/manage-users/teacher" },
    ],
  },
  {
    key: "manage-schools",
    label: "Manajemen Sekolah",
    href: "/admin/dashboard/manage-schools",
    icon: NotebookIcon,
  },
  {
    key: "manage-material",
    label: "Kelola Materi",
    href: "/admin/dashboard/manage-material",
    icon: NotebookIcon,
  },
  {
    key: "manage-diagnostics",
    label: "Kelola Diagnostik",
    href: "/admin/dashboard/manage-diagnostics",
    icon: DocumentIcon,
  },
  {
    key: "manage-remedial",
    label: "Kelola Remedial",
    href: "/admin/dashboard/manage-remedial",
    icon: DocumentIcon,
  },
  {
    key: "manage-tka",
    label: "Kelola TKA",
    href: "/admin/dashboard/manage-tka",
    icon: ClipboardIcon,
  },
  {
    key: "jangkauan-sistem",
    label: "Jangkauan Sistem",
    href: "/admin/dashboard/jangkauan-sistem",
    icon: SystemReachIcon,
  },
];

const parentDashboardSidebarInitRoutes: IDashboardSidebarRouteItem[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    href: "/parent/dashboard",
    icon: DashboardIcon,
  },
  {
    key: "notifications",
    label: "Notifikasi",
    href: notificationPathByRole.parent,
    icon: NotificationIcon,
  },

  {
    key: "profil",
    label: "Profil",
    href: "/parent/dashboard/profil",
    icon: ProfileIcon,
  },
];

function withNotificationBadgeCount(
  items: IDashboardSidebarRouteItem[],
  notificationBadgeCount?: number,
): IDashboardSidebarRouteItem[] {
  return items.map((item) =>
    item.key === "notifications"
      ? {
          ...item,
          badgeCount: notificationBadgeCount,
        }
      : item,
  );
}

export function getStudentDashboardSidebarRoutes(
  options?: DashboardSidebarRouteOptions,
): IDashboardSidebarRouteItem[] {
  return withNotificationBadgeCount(
    studentDashboardSidebarRoutes,
    options?.notificationBadgeCount,
  );
}

export function getDashboardSidebarRoutesByRole(
  role: UserRole | null,
  options?: DashboardSidebarRouteOptions,
): IDashboardSidebarRouteItem[] {
  return getDashboardSidebarInitRoutesByRole(role, options);
}

export function resolveDashboardSidebarRouteKey(
  pathname: string,
): DashboardSidebarRouteKey {
  const normalizedPathname = pathname.replace(/\/+$/, "");
  const isAdminDashboard = normalizedPathname.startsWith("/admin/dashboard");
  const isTeacherDashboard =
    normalizedPathname.startsWith("/teacher/dashboard");

  if (isAdminDashboard) {
    if (normalizedPathname.includes("/dashboard/notifikasi")) {
      return "notifications";
    }

    if (
      normalizedPathname.includes("/dashboard/class-list") ||
      normalizedPathname.includes("/dashboard/learning-analytics")
    ) {
      return "class list";
    }

    if (normalizedPathname.includes("/dashboard/manage-material")) {
      return "manage-material";
    }

    if (normalizedPathname.includes("/dashboard/manage-diagnostics")) {
      return "manage-diagnostics";
    }

    if (normalizedPathname.includes("/dashboard/manage-remedial")) {
      return "manage-remedial";
    }

    if (normalizedPathname.includes("/dashboard/manage-tka")) {
      return "manage-tka";
    }

    if (normalizedPathname.includes("/dashboard/manage-users")) {
      return "manage-users";
    }

    if (normalizedPathname.includes("/dashboard/manage-schools")) {
      return "manage-schools";
    }

    if (normalizedPathname.includes("/dashboard/jangkauan-sistem")) {
      return "jangkauan-sistem";
    }

    return "dashboard";
  }

  if (isTeacherDashboard) {
    if (normalizedPathname.includes("/dashboard/manage-material")) {
      return "manage-material";
    }

    if (normalizedPathname.includes("/dashboard/class-list")) {
      return "class list";
    }

    if (
      normalizedPathname.includes("/dashboard/manage-diagnostics") ||
      normalizedPathname.includes("/dashboard/lad")
    ) {
      return "manage-diagnostics";
    }

    if (normalizedPathname.includes("/dashboard/manage-remedial")) {
      return "manage-remedial";
    }

    if (normalizedPathname.includes("/dashboard/manage-tka")) {
      return "manage-tka";
    }

    if (normalizedPathname.includes("/dashboard/notifikasi")) {
      return "notifications";
    }

    if (normalizedPathname.includes("/dashboard/profil")) {
      return "profile";
    }

    return "dashboard";
  }

  if (normalizedPathname.startsWith("/student/tka")) {
    return "tka";
  }

  if (normalizedPathname.includes("/dashboard/tka")) {
    return "tka";
  }

  if (normalizedPathname.includes("/dashboard/notifikasi")) {
    return "notifications";
  }

  if (normalizedPathname.includes("/dashboard/lad")) {
    return "lad";
  }

  if (normalizedPathname.includes("/dashboard/profil")) {
    return "profil";
  }

  return "dashboard";
}

export function resolveStudentDashboardRouteKey(
  pathname: string,
): DashboardSidebarRouteKey {
  return resolveDashboardSidebarRouteKey(pathname);
}

export function getDashboardSidebarInitRoutesByRole(
  role: UserRole | null,
  options?: DashboardSidebarRouteOptions,
): IDashboardSidebarRouteItem[] {
  let routes: IDashboardSidebarRouteItem[] = [];

  if (role === "student") {
    routes = studentDashboardSidebarRoutes;
  } else if (role === "teacher" || role === "counselor") {
    routes = teacherDashboardSidebarInitRoutes;
  } else if (role === "admin") {
    routes = adminDashboardSidebarInitRoutes;
  } else if (role === "parent") {
    routes = parentDashboardSidebarInitRoutes;
  }

  return withNotificationBadgeCount(routes, options?.notificationBadgeCount);
}
