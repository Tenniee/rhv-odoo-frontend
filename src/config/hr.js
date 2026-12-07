// frontend/src/config/hr.js
import { departmentName } from "@/lib/org";

// The boxes HR can change on an employee record. Rename a `key` to match your API.
export const HR_EMPLOYEE_FIELDS = [
  { key: "first_name", label: "First name", required: true },
  { key: "last_name", label: "Surname", required: true },
  { key: "employee_number", label: "Staff number" },
  { key: "job_title", label: "Job title" },
  { key: "department_id", label: "Department", type: "select", optionsFrom: "/departments", view: (r) => departmentName(r) },
  { key: "hire_date", label: "Date they started", type: "date" },
  { key: "email", label: "Email address", type: "email" },
  { key: "phone", label: "Phone number", type: "tel" },
];

export const HR_REPORTS = [
  { key: "leave", icon: "🌴", title: "Leave", text: "Who is on leave, and how many days are used", filters: ["department", "dates"] },
  { key: "headcount", icon: "👥", title: "Headcount", text: "How many staff in each department", filters: ["department"] },
];