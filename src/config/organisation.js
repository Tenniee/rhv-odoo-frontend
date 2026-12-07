// frontend/src/config/organisation.js
import { departmentName } from "@/lib/org";
import { shortDate } from "@/lib/tasks";

// The boxes on each form. `key` is the field name the backend expects.
//   required      -> the form will not save until it is filled in
//   type          -> "text" (default) | "select" | "email" | "tel" | "date"
//   optionsFrom   -> for "select": the endpoint that lists the choices
//   view          -> optional: how to show the value on the detail page
//
// Department and location codes are made from the name automatically
// (see the "new" pages), so nobody has to type them.

export const DEPARTMENT_FIELDS = [{ key: "name", label: "Department name", required: true, hint: "For example: Pharmacy" }];

export const LOCATION_FIELDS = [
  { key: "name", label: "Location name", required: true, hint: "For example: Main Store" },
  {
    key: "owner_department_id",
    label: "Which department looks after it?",
    type: "select",
    optionsFrom: "/departments?limit=100",
    hint: "Optional.",
  },
];

export const EMPLOYEE_FIELDS = [
  { key: "first_name", label: "First name", required: true },
  { key: "last_name", label: "Surname", required: true },
  { key: "employee_no", label: "Staff number", required: true, hint: "The number on the staff ID card." },
  { key: "department_id", label: "Department", type: "select", optionsFrom: "/departments?limit=100", view: (r) => departmentName(r) },
  { key: "employee_category", label: "Type of staff", hint: "Optional. For example: Nurse, Doctor, Admin." },
  { key: "email", label: "Email address", type: "email" },
  { key: "phone", label: "Phone number", type: "tel" },
  { key: "hired_on", label: "Date they started", type: "date", view: (r) => (r.hired_on ? shortDate(r.hired_on) : "") },
];