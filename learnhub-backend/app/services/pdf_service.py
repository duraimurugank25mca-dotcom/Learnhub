import base64
from io import BytesIO
from types import SimpleNamespace

from PIL import Image, ImageDraw
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.models.resume import Resume, ResumeTemplate


def _safe(val: str | None) -> str:
    if not val:
        return ""
    return (
        val.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace("\n", "<br/>")
    )


def _format_languages(resume: Resume) -> list[str]:
    lang_strings: list[str] = []
    for lang in getattr(resume, "languages", None) or []:
        if isinstance(lang, dict):
            l_name = lang.get("language", "")
            prof = lang.get("proficiency", "")
            if l_name:
                lang_strings.append(f"{l_name} ({prof})" if prof else l_name)
    return lang_strings


def _initials(name: str | None) -> str:
    parts = [p[0].upper() for p in (name or "U").split() if p]
    return "".join(parts[:2]) or "U"


def _circular_photo_reader(photo_url: str | None) -> ImageReader | None:
    if not photo_url or not photo_url.startswith("data:image/"):
        return None
    try:
        _, b64_data = photo_url.split(",", 1)
        raw = base64.b64decode(b64_data)
        img = Image.open(BytesIO(raw)).convert("RGBA")
        side = min(img.size)
        left = (img.width - side) // 2
        top = (img.height - side) // 2
        cropped = img.crop((left, top, left + side, top + side)).resize((320, 320), Image.Resampling.LANCZOS)

        mask = Image.new("L", (320, 320), 0)
        draw = ImageDraw.Draw(mask)
        draw.ellipse((0, 0, 319, 319), fill=255)
        cropped.putalpha(mask)

        out = BytesIO()
        cropped.save(out, format="PNG")
        out.seek(0)
        return ImageReader(out)
    except Exception:
        return None


def _build_classic_pdf(resume: Resume, buffer: BytesIO) -> bytes:
    """Template 1: Classic single-column minimalist A4 resume with bottom charcoal bar."""
    page_w, _ = A4
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=16 * mm,
        title=f"{resume.full_name} - Resume",
    )

    def _draw_footer_bar(canvas, _doc):
        canvas.saveState()
        canvas.setFillColor(colors.HexColor("#595959"))
        canvas.rect(0, 0, page_w, 7 * mm, stroke=0, fill=1)
        canvas.restoreState()

    base = getSampleStyleSheet()
    dark = colors.HexColor("#222222")
    body_c = colors.HexColor("#4B5563")
    muted_c = colors.HexColor("#6B7280")
    line_c = colors.HexColor("#D1D5DB")

    name_style = ParagraphStyle(
        "ClassicName",
        parent=base["Title"],
        fontName="Helvetica-Bold",
        fontSize=22,
        leading=26,
        textColor=dark,
        alignment=TA_CENTER,
        spaceAfter=2,
    )
    subtitle_style = ParagraphStyle(
        "ClassicSubtitle",
        parent=base["Normal"],
        fontName="Helvetica",
        fontSize=11,
        leading=14,
        textColor=body_c,
        alignment=TA_CENTER,
        spaceAfter=10,
    )
    contact_style = ParagraphStyle(
        "ClassicContact",
        parent=base["Normal"],
        fontName="Helvetica",
        fontSize=8.8,
        leading=12,
        textColor=body_c,
        alignment=TA_CENTER,
    )
    section_heading = ParagraphStyle(
        "ClassicSecHead",
        parent=base["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=11.5,
        leading=15,
        textColor=dark,
        spaceBefore=12,
        spaceAfter=3,
    )
    meta_style = ParagraphStyle(
        "ClassicMeta",
        parent=base["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=12,
        textColor=muted_c,
        spaceAfter=1,
    )
    item_bold = ParagraphStyle(
        "ClassicItemBold",
        parent=base["Normal"],
        fontName="Helvetica-Bold",
        fontSize=9.5,
        leading=13,
        textColor=dark,
        spaceAfter=2,
    )
    body_style = ParagraphStyle(
        "ClassicBody",
        parent=base["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=13.5,
        textColor=body_c,
        spaceAfter=7,
    )

    story: list = []
    story.append(Paragraph(_safe((resume.full_name or "").upper()), name_style))
    if resume.title:
        story.append(Paragraph(_safe(resume.title), subtitle_style))

    contacts = [p for p in [resume.phone, resume.email, resume.address] if p]
    if contacts:
        story.append(HRFlowable(width="100%", thickness=0.6, color=line_c, spaceAfter=5))
        story.append(Paragraph(_safe("    |    ".join(contacts)), contact_style))
        story.append(Spacer(1, 5))
        story.append(HRFlowable(width="100%", thickness=0.6, color=line_c, spaceAfter=6))
    else:
        story.append(HRFlowable(width="100%", thickness=0.6, color=line_c, spaceAfter=6))

    if resume.career_objective:
        story.append(Paragraph("ABOUT ME", section_heading))
        story.append(HRFlowable(width="100%", thickness=0.6, color=line_c, spaceAfter=6))
        story.append(Paragraph(_safe(resume.career_objective), body_style))

    if resume.education:
        story.append(Paragraph("EDUCATION", section_heading))
        story.append(HRFlowable(width="100%", thickness=0.6, color=line_c, spaceAfter=6))
        for edu in resume.education:
            meta_parts = [p for p in [edu.institution_name, edu.year_of_passing] if p]
            if meta_parts:
                story.append(Paragraph(_safe(" | ".join(meta_parts)), meta_style))
            story.append(Paragraph(_safe(edu.degree), item_bold))
            desc_parts = [p for p in [edu.department, f"GPA: {edu.score}" if edu.score else None] if p]
            if desc_parts:
                story.append(Paragraph(_safe(" — ".join(desc_parts)), body_style))
            else:
                story.append(Spacer(1, 3))

    if resume.internships:
        story.append(Paragraph("WORK EXPERIENCE", section_heading))
        story.append(HRFlowable(width="100%", thickness=0.6, color=line_c, spaceAfter=6))
        for intern in resume.internships:
            meta_parts = [p for p in [intern.company_name, intern.duration] if p]
            if meta_parts:
                story.append(Paragraph(_safe(" | ".join(meta_parts)), meta_style))
            story.append(Paragraph(_safe(intern.role), item_bold))
            if intern.description:
                story.append(Paragraph(_safe(intern.description), body_style))
            else:
                story.append(Spacer(1, 3))

    if resume.skills:
        story.append(Paragraph("SKILLS", section_heading))
        story.append(HRFlowable(width="100%", thickness=0.6, color=line_c, spaceAfter=6))
        skill_cells = [Paragraph(f"• {_safe(sk.skill_name)}", body_style) for sk in resume.skills]
        rows = []
        for idx in range(0, len(skill_cells), 3):
            row = skill_cells[idx : idx + 3]
            while len(row) < 3:
                row.append(Paragraph("", body_style))
            rows.append(row)
        skill_table = Table(rows, colWidths=[58 * mm, 58 * mm, 58 * mm])
        skill_table.setStyle(
            TableStyle(
                [
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("LEFTPADDING", (0, 0), (-1, -1), 0),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                    ("TOPPADDING", (0, 0), (-1, -1), 0),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
                ]
            )
        )
        story.append(skill_table)

    doc.build(story, onFirstPage=_draw_footer_bar, onLaterPages=_draw_footer_bar)
    return buffer.getvalue()


def _build_executive_pdf(resume: Resume, buffer: BytesIO) -> bytes:
    """Template 2: Executive navy top banner + light-gray sidebar + right timeline."""
    page_w, page_h = A4
    sidebar_w = 72 * mm
    main_w = page_w - sidebar_w
    banner_h = 46 * mm

    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=0,
        leftMargin=0,
        topMargin=0,
        bottomMargin=10 * mm,
        title=f"{resume.full_name} - Resume",
    )

    navy = colors.HexColor("#203347")
    sidebar_bg = colors.HexColor("#E5E7EB")
    rule_c = colors.HexColor("#94A3B8")
    body_c = colors.HexColor("#334155")
    muted_c = colors.HexColor("#64748B")

    photo_reader = _circular_photo_reader(getattr(resume, "photo_url", None))
    initials_txt = _initials(resume.full_name)

    def _draw_first_page(canvas, _doc):
        canvas.saveState()
        # Left gray sidebar full height
        canvas.setFillColor(sidebar_bg)
        canvas.rect(0, 0, sidebar_w, page_h, stroke=0, fill=1)
        # Top full-width navy banner
        canvas.setFillColor(navy)
        canvas.rect(0, page_h - banner_h, page_w, banner_h, stroke=0, fill=1)

        # Overlapping circular photo / avatar on left
        cx = sidebar_w / 2
        cy = page_h - banner_h + 2 * mm
        r = 18.5 * mm

        canvas.setFillColor(colors.white)
        canvas.circle(cx, cy, r + 1.6 * mm, stroke=0, fill=1)

        if photo_reader is not None:
            canvas.drawImage(
                photo_reader,
                cx - r,
                cy - r,
                width=2 * r,
                height=2 * r,
                mask="auto",
            )
        else:
            canvas.setFillColor(colors.HexColor("#334E68"))
            canvas.circle(cx, cy, r, stroke=0, fill=1)
            canvas.setFillColor(colors.white)
            canvas.setFont("Helvetica-Bold", 18)
            canvas.drawCentredString(cx, cy - 6, initials_txt)

        canvas.restoreState()

    def _draw_later_pages(canvas, _doc):
        canvas.saveState()
        canvas.setFillColor(sidebar_bg)
        canvas.rect(0, 0, sidebar_w, page_h, stroke=0, fill=1)
        canvas.restoreState()

    base = getSampleStyleSheet()
    banner_name = ParagraphStyle(
        "ExecBannerName",
        parent=base["Title"],
        fontName="Helvetica-Bold",
        fontSize=21,
        leading=25,
        textColor=colors.white,
        alignment=TA_LEFT,
        spaceAfter=3,
    )
    banner_role = ParagraphStyle(
        "ExecBannerRole",
        parent=base["Normal"],
        fontName="Helvetica",
        fontSize=10.5,
        leading=13,
        textColor=colors.HexColor("#E2E8F0"),
        alignment=TA_LEFT,
    )
    side_heading = ParagraphStyle(
        "ExecSideHead",
        parent=base["Heading3"],
        fontName="Helvetica-Bold",
        fontSize=10,
        leading=13,
        textColor=navy,
        spaceBefore=10,
        spaceAfter=2,
    )
    side_text = ParagraphStyle(
        "ExecSideText",
        parent=base["Normal"],
        fontName="Helvetica",
        fontSize=8.5,
        leading=12.5,
        textColor=body_c,
        spaceAfter=3,
    )
    main_heading = ParagraphStyle(
        "ExecMainHead",
        parent=base["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=11,
        leading=14,
        textColor=navy,
        spaceBefore=10,
        spaceAfter=2,
    )
    item_title = ParagraphStyle(
        "ExecItemTitle",
        parent=base["Normal"],
        fontName="Helvetica-Bold",
        fontSize=9.5,
        leading=13,
        textColor=navy,
        spaceAfter=1,
    )
    date_right = ParagraphStyle(
        "ExecDateRight",
        parent=base["Normal"],
        fontName="Helvetica",
        fontSize=8.5,
        leading=12,
        textColor=muted_c,
        alignment=TA_RIGHT,
    )
    item_sub = ParagraphStyle(
        "ExecItemSub",
        parent=base["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=12.5,
        textColor=body_c,
        spaceAfter=2,
    )
    main_body = ParagraphStyle(
        "ExecBody",
        parent=base["Normal"],
        fontName="Helvetica",
        fontSize=8.8,
        leading=12.5,
        textColor=body_c,
        spaceAfter=3,
    )

    # Top banner flow
    banner_right = [
        Paragraph(_safe((resume.full_name or "").upper()), banner_name),
        Paragraph(_safe((resume.title or "").upper()), banner_role),
    ]
    banner_table = Table([["", banner_right]], colWidths=[sidebar_w, main_w], rowHeights=[banner_h])
    banner_table.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (1, 0), (1, 0), 10 * mm),
                ("RIGHTPADDING", (1, 0), (1, 0), 12 * mm),
                ("TOPPADDING", (0, 0), (-1, -1), 12 * mm),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 10 * mm),
            ]
        )
    )

    # Left sidebar flow
    left_flow: list = []
    left_flow.append(Paragraph("CONTACT", side_heading))
    left_flow.append(HRFlowable(width="100%", thickness=0.7, color=rule_c, spaceAfter=5))
    for line in [resume.phone, resume.email, resume.address, resume.portfolio_url]:
        if line:
            left_flow.append(Paragraph(_safe(line), side_text))

    if resume.skills:
        left_flow.append(Paragraph("SKILLS", side_heading))
        left_flow.append(HRFlowable(width="100%", thickness=0.7, color=rule_c, spaceAfter=5))
        for sk in resume.skills:
            left_flow.append(Paragraph(f"• {_safe(sk.skill_name)}", side_text))

    langs = _format_languages(resume)
    if langs:
        left_flow.append(Paragraph("LANGUAGES", side_heading))
        left_flow.append(HRFlowable(width="100%", thickness=0.7, color=rule_c, spaceAfter=5))
        for l_str in langs:
            left_flow.append(Paragraph(f"• {_safe(l_str)}", side_text))

    ref_raw = getattr(resume, "reference_info", None)
    if isinstance(ref_raw, dict) and any(ref_raw.values()):
        left_flow.append(Paragraph("REFERENCE", side_heading))
        left_flow.append(HRFlowable(width="100%", thickness=0.7, color=rule_c, spaceAfter=5))
        if ref_raw.get("name"):
            left_flow.append(Paragraph(f"<b>{_safe(ref_raw.get('name'))}</b>", side_text))
        if ref_raw.get("role"):
            left_flow.append(Paragraph(_safe(ref_raw.get("role")), side_text))
        if ref_raw.get("phone"):
            left_flow.append(Paragraph(f"Phone: {_safe(ref_raw.get('phone'))}", side_text))
        if ref_raw.get("email"):
            left_flow.append(Paragraph(f"Email: {_safe(ref_raw.get('email'))}", side_text))

    # Right main column flow
    right_flow: list = []
    if resume.career_objective:
        right_flow.append(Paragraph("PROFILE", main_heading))
        right_flow.append(HRFlowable(width="100%", thickness=0.7, color=rule_c, spaceAfter=6))
        right_flow.append(Paragraph(_safe(resume.career_objective), main_body))

    if resume.internships:
        right_flow.append(Paragraph("WORK EXPERIENCE", main_heading))
        right_flow.append(HRFlowable(width="100%", thickness=0.7, color=rule_c, spaceAfter=6))
        for intern in resume.internships:
            hdr_row = Table(
                [
                    [
                        Paragraph(_safe(intern.company_name), item_title),
                        Paragraph(_safe(intern.duration or ""), date_right),
                    ]
                ],
                colWidths=[78 * mm, 38 * mm],
            )
            hdr_row.setStyle(
                TableStyle(
                    [
                        ("VALIGN", (0, 0), (-1, -1), "TOP"),
                        ("LEFTPADDING", (0, 0), (-1, -1), 0),
                        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                        ("TOPPADDING", (0, 0), (-1, -1), 0),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
                    ]
                )
            )
            right_flow.append(hdr_row)
            if intern.role:
                right_flow.append(Paragraph(_safe(intern.role), item_sub))
            if intern.description:
                for line in intern.description.splitlines():
                    clean = line.strip().lstrip("•").strip()
                    if clean:
                        right_flow.append(Paragraph(f"• {_safe(clean)}", main_body))
            right_flow.append(Spacer(1, 4))

    if resume.education:
        right_flow.append(Paragraph("EDUCATION", main_heading))
        right_flow.append(HRFlowable(width="100%", thickness=0.7, color=rule_c, spaceAfter=6))
        for edu in resume.education:
            hdr_row = Table(
                [
                    [
                        Paragraph(_safe(edu.degree), item_title),
                        Paragraph(_safe(edu.year_of_passing or ""), date_right),
                    ]
                ],
                colWidths=[78 * mm, 38 * mm],
            )
            hdr_row.setStyle(
                TableStyle(
                    [
                        ("VALIGN", (0, 0), (-1, -1), "TOP"),
                        ("LEFTPADDING", (0, 0), (-1, -1), 0),
                        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                        ("TOPPADDING", (0, 0), (-1, -1), 0),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
                    ]
                )
            )
            right_flow.append(hdr_row)
            inst_parts = [p for p in [edu.department, edu.institution_name] if p]
            if inst_parts:
                right_flow.append(Paragraph(_safe(" | ".join(inst_parts)), item_sub))
            if edu.score:
                right_flow.append(Paragraph(f"<b>GPA:</b> {_safe(edu.score)}", main_body))
            right_flow.append(Spacer(1, 4))

    if not left_flow:
        left_flow.append(Spacer(1, 1))
    if not right_flow:
        right_flow.append(Spacer(1, 1))

    body_table = Table([[left_flow, right_flow]], colWidths=[sidebar_w, main_w])
    body_table.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (0, 0), 11 * mm),
                ("RIGHTPADDING", (0, 0), (0, 0), 8 * mm),
                ("TOPPADDING", (0, 0), (0, 0), 22 * mm),
                ("BOTTOMPADDING", (0, 0), (0, 0), 8 * mm),
                ("LEFTPADDING", (1, 0), (1, 0), 10 * mm),
                ("RIGHTPADDING", (1, 0), (1, 0), 12 * mm),
                ("TOPPADDING", (1, 0), (1, 0), 6 * mm),
                ("BOTTOMPADDING", (1, 0), (1, 0), 8 * mm),
            ]
        )
    )

    doc.build([banner_table, body_table], onFirstPage=_draw_first_page, onLaterPages=_draw_later_pages)
    return buffer.getvalue()


def generate_resume_pdf(resume: Resume) -> bytes:
    """Generate an A4 PDF document for the given Resume using ReportLab."""
    buffer = BytesIO()
    template = (resume.template_name or "classic").lower()
    if template == "executive":
        return _build_executive_pdf(resume, buffer)
    return _build_classic_pdf(resume, buffer)


def generate_template_pdf(template: ResumeTemplate) -> bytes:
    """Render an A4 PDF preview from a ResumeTemplate JSON structure."""
    def _ns_list(items: list[dict] | None) -> list[SimpleNamespace]:
        return [SimpleNamespace(**item) for item in (items or []) if isinstance(item, dict)]

    pseudo_resume = SimpleNamespace(
        title=template.title,
        template_name=template.template_name,
        full_name=template.sample_full_name,
        email=template.sample_email,
        phone=template.sample_phone,
        address=template.address,
        linkedin_url=template.linkedin_url,
        github_url=template.github_url,
        portfolio_url=template.portfolio_url,
        photo_url=None,
        career_objective=template.career_objective,
        education=_ns_list(template.education),
        skills=_ns_list(template.skills),
        projects=_ns_list(template.projects),
        internships=_ns_list(template.internships),
        certifications=_ns_list(template.certifications),
        achievements=_ns_list(template.achievements),
        languages=template.languages or [],
        reference_info=template.reference_info or {},
    )
    return generate_resume_pdf(pseudo_resume)  # type: ignore[arg-type]
