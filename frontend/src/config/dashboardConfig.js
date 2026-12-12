// src/config/dashboardConfig.js



// Instructor Links
export const instructorLinks = [
  {
    title: "Manage Courses",
    description: "Add, edit, or delete your courses",
    icon: "📘",
    route: "/instructor/courses",
  },
  {
    title: "Enrolled Students",
    description: "View students enrolled in your courses",
    icon: "🎓",
    route: "/instructor/students",
  },
  
];

// Admin Links
export const adminLinks = [
  {
    title: "Manage Users",
    description: "Add, edit, or remove users",
    icon: "👥",
    route: "/manage-users",
  },
  {
    title: "Manage Courses",
    description: "View and manage all courses",
    icon: "📚",
    route: "/manage-courses",
  },
];

// Student Links
export const studentLinks = [

  {
    title: "My Assignments",
    description: "View and submit your assignments",
    icon: "📝",
    route: "/assignments",
    thumbnail: "/images/assignments.png",
  },
  
  {
    title: "My Courses",
    description: "View enrolled and available courses",
    route: "/my-enrollments",
    icon: "📚",
    thumbnail: "/images/courses.png",
  },
  {
    title: "All Courses",
    description: "Browse and enroll in new courses",
    icon: "📘",
    route: "/courses", // ✅ must match DashboardCard 'route'
  },
];
