import { ResumeTemplateName } from "../types";

export interface TemplateStyleMeta {
  id: ResumeTemplateName;
  name: string;
  tag: string;
  description: string;
  accentClass: string;
}

export const RESUME_TEMPLATE_STYLES: TemplateStyleMeta[] = [
  {
    id: "classic",
    name: "Classic Clean",
    tag: "Single Column Minimalist",
    description:
      "Centered name & contact header, clean horizontal dividers, 3-column skills grid, and charcoal footer bar.",
    accentClass: "bg-[#595959]",
  },
  {
    id: "executive",
    name: "Executive Timeline",
    tag: "Navy Banner & Sidebar",
    description:
      "Dark navy header with circular photo, gray sidebar for contact/skills/languages/reference, and timeline main column.",
    accentClass: "bg-[#203347]",
  },
];
