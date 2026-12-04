import json
from pathlib import Path

from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.assessment import Option, Question, Test
from app.models.auth import College, User
from app.models.course import Category, Course, Lesson, Section
from app.models.resume import ResumeTemplate
from app.services.rbac import seed_permissions
from app.utils.security import hash_password


def seed_database(db: Session | None = None) -> None:
    own_session = db is None
    if db is None:
        db = SessionLocal()

    try:
        seed_permissions(db)
        # 1. Seed initial colleges: KSR, JKKM, JKKN
        initial_colleges = [
            {
                "name": "K.S.R. College of Engineering",
                "code": "KSR",
                "description": "Premier autonomous engineering institution focused on innovation, skill mastery, and career readiness.",
                "address": "Tiruchengode, Tamil Nadu",
            },
            {
                "name": "J.K.K. Munirajah College of Technology",
                "code": "JKKM",
                "description": "Empowering future engineers with industry-aligned technical training and placement preparation.",
                "address": "T.N. Palayam, Gobi, Tamil Nadu",
            },
            {
                "name": "J.K.K. Nattraja College of Engineering and Technology",
                "code": "JKKN",
                "description": "Dedicated to academic excellence, holistic career development, and modern software skills.",
                "address": "Komarapalayam, Tamil Nadu",
            },
        ]

        college_map: dict[str, College] = {}
        for item in initial_colleges:
            col = db.query(College).filter(College.code == item["code"]).first()
            if not col:
                col = College(**item, is_active=True)
                db.add(col)
                db.flush()
            college_map[item["code"]] = col

        # 1b. Seed all Tamil Nadu colleges from bundled dataset
        tn_data_path = Path(__file__).resolve().parent.parent / "data" / "tamilnadu_colleges.json"
        if tn_data_path.exists():
            with tn_data_path.open("r", encoding="utf-8") as f:
                tn_colleges = json.load(f)
            existing_codes = {row[0] for row in db.query(College.code).all()}
            new_colleges = [
                College(
                    name=item["name"][:200],
                    code=item["code"][:32],
                    address=(item.get("address") or "")[:500] or None,
                    description=item.get("description") or None,
                    is_active=True,
                )
                for item in tn_colleges
                if item.get("code") and item["code"][:32] not in existing_codes
            ]
            if new_colleges:
                db.bulk_save_objects(new_colleges)
                db.flush()

        # 2. Seed Central Super Admin
        admin_user = db.query(User).filter(User.email == "admin@learnhub.edu").first()
        if not admin_user:
            admin_user = User(
                college_id=None,
                email="admin@learnhub.edu",
                college_roll_id="SUPERADMIN",
                full_name="Central Super Admin",
                password_hash=hash_password("Admin@123"),
                role="SUPER_ADMIN",
                department="Central Administration",
                is_active=True,
            )
            db.add(admin_user)
            db.flush()

        # 3. Seed Sample Students across KSR, JKKM, JKKN
        sample_students = [
            {
                "college_code": "KSR",
                "email": "arjun@ksr.edu",
                "college_roll_id": "KSR2026001",
                "full_name": "Arjun Karthik",
                "department": "Computer Science & Engineering",
                "year_of_study": "Final Year",
                "phone": "+91 9876543210",
            },
            {
                "college_code": "JKKM",
                "email": "priya@jkkm.edu",
                "college_roll_id": "JKKM2026001",
                "full_name": "Priya Dharshini",
                "department": "Information Technology",
                "year_of_study": "Third Year",
                "phone": "+91 9876501234",
            },
            {
                "college_code": "JKKN",
                "email": "vikram@jkkn.edu",
                "college_roll_id": "JKKN2026001",
                "full_name": "Vikram Aditya",
                "department": "Electronics & Communication",
                "year_of_study": "Final Year",
                "phone": "+91 9876598765",
            },
        ]
        for st in sample_students:
            if not db.query(User).filter(User.email == st["email"]).first():
                db.add(
                    User(
                        college_id=college_map[st["college_code"]].id,
                        email=st["email"],
                        college_roll_id=st["college_roll_id"],
                        full_name=st["full_name"],
                        password_hash=hash_password("Student@123"),
                        role="STUDENT",
                        department=st["department"],
                        year_of_study=st["year_of_study"],
                        phone=st["phone"],
                        is_active=True,
                    )
                )

        db.flush()

        # 4. Seed Categories
        cat_specs = [
            ("Full-Stack Web Development", "full-stack-web-development", "React, TypeScript, FastAPI & modern web engineering", "Code"),
            ("Python & Data Structures", "python-data-structures", "Master Python programming, algorithms, and problem solving", "Terminal"),
            ("Database & SQL Mastery", "database-sql-mastery", "PostgreSQL, relational modeling, indexing, and query tuning", "Database"),
            ("Career & Placement Prep", "career-placement-prep", "Aptitude, interview preparation, and technical communication", "Briefcase"),
        ]
        cat_map: dict[str, Category] = {}
        for name, slug, desc, icon in cat_specs:
            cat = db.query(Category).filter(Category.slug == slug).first()
            if not cat:
                cat = Category(name=name, slug=slug, description=desc, icon=icon)
                db.add(cat)
                db.flush()
            cat_map[slug] = cat

        # 5. Seed Sample Published Courses if none exist
        if db.query(Course).count() == 0:
            courses_data = [
                {
                    "title": "Modern Full-Stack Development with React & FastAPI",
                    "slug": "modern-fullstack-react-fastapi",
                    "subtitle": "Build production-ready web apps with TypeScript, Tailwind CSS, FastAPI & PostgreSQL",
                    "description": "Learn how to architect, build, and deploy full-stack SaaS platforms from scratch. Covers REST APIs, JWT authentication, relational database design, and responsive UI engineering.",
                    "learning_objectives": [
                        "Design normalized PostgreSQL schemas with SQLAlchemy ORM",
                        "Build secure JWT & Argon2 authentication backends in FastAPI",
                        "Create responsive, type-safe React + TypeScript dashboards",
                        "Deploy full-stack applications with clean modular architecture",
                    ],
                    "instructor_name": "Dr. S. Ramesh Kumar",
                    "instructor_bio": "Principal Software Architect with 14+ years of industry and academic mentoring experience.",
                    "category_slug": "full-stack-web-development",
                    "level": "Intermediate",
                    "duration_minutes": 185,
                    "sections": [
                        (
                            "Foundations & Architecture",
                            "Set up the full-stack workspace and understand client-server architecture",
                            [
                                ("Welcome to Full-Stack Engineering", "Overview of REST APIs, SPA architecture, and database persistence.", 420, True),
                                ("Setting Up FastAPI & PostgreSQL", "Connecting SQLAlchemy 2.0 and running Alembic migrations.", 680, False),
                            ],
                        ),
                        (
                            "Authentication & Frontend Integration",
                            "Implement JWT security and build the React UI",
                            [
                                ("Argon2 Hashing & JWT Tokens", "Securing credentials and role-based API endpoints.", 750, False),
                                ("Connecting React with Axios Interceptors", "Managing auth state, protected routes, and error toasts.", 840, False),
                            ],
                        ),
                    ],
                },
                {
                    "title": "Python Programming & Data Structures for Placements",
                    "slug": "python-dsa-placements",
                    "subtitle": "Crack technical coding rounds with clean Python patterns, complexity analysis, and DSA",
                    "description": "A structured placement preparation course covering Python internals, arrays, strings, recursion, stacks, queues, trees, and dynamic programming patterns.",
                    "learning_objectives": [
                        "Write idiomatic, optimal Python solutions under time constraints",
                        "Analyze time and space complexity using Big-O notation",
                        "Solve classic interview problems on trees, graphs, and hashing",
                    ],
                    "instructor_name": "Prof. Ananya Natarajan",
                    "instructor_bio": "Lead Placement Trainer specializing in Algorithms and Competitive Coding.",
                    "category_slug": "python-data-structures",
                    "level": "Beginner",
                    "duration_minutes": 140,
                    "sections": [
                        (
                            "Python Core & Complexity",
                            "Foundations of Pythonic coding and algorithmic analysis",
                            [
                                ("Time & Space Complexity Demystified", "Understanding Big-O with real code examples.", 540, True),
                                ("Lists, Dictionaries & Sets Internals", "Using hash maps to reduce O(n^2) solutions to O(n).", 660, False),
                            ],
                        ),
                        (
                            "Trees, Recursion & Problem Solving",
                            "Master recursion and hierarchical data structures",
                            [
                                ("Recursion & Backtracking Patterns", "Step-by-step trace trees for placement questions.", 780, False),
                            ],
                        ),
                    ],
                },
                {
                    "title": "PostgreSQL & Relational Database Engineering",
                    "slug": "postgresql-database-engineering",
                    "subtitle": "Master normalization, joins, window functions, and indexing strategies",
                    "description": "Deep dive into relational database design and SQL querying using PostgreSQL. Ideal for backend engineers and campus placement database interviews.",
                    "learning_objectives": [
                        "Normalize schemas up to 3NF and BCNF",
                        "Write complex JOINs, CTEs, and window functions",
                        "Optimize slow queries using EXPLAIN ANALYZE and B-Tree indexes",
                    ],
                    "instructor_name": "Karthik Subramanian",
                    "instructor_bio": "Senior Database Reliability Engineer & Mentor.",
                    "category_slug": "database-sql-mastery",
                    "level": "Intermediate",
                    "duration_minutes": 120,
                    "sections": [
                        (
                            "Schema Design & Normalization",
                            "Designing multi-tenant tables with foreign keys and constraints",
                            [
                                ("Primary Keys, Foreign Keys & Constraints", "Enforcing data integrity at the database layer.", 600, True),
                                ("Indexing & Query Performance", "When and how to create composite and partial indexes.", 720, False),
                            ],
                        ),
                    ],
                },
            ]

            for cdata in courses_data:
                course = Course(
                    title=cdata["title"],
                    slug=cdata["slug"],
                    subtitle=cdata["subtitle"],
                    description=cdata["description"],
                    learning_objectives=cdata["learning_objectives"],
                    instructor_name=cdata["instructor_name"],
                    instructor_bio=cdata["instructor_bio"],
                    category_id=cat_map[cdata["category_slug"]].id,
                    created_by=admin_user.id,
                    level=cdata["level"],
                    duration_minutes=cdata["duration_minutes"],
                    is_published=True,
                )
                db.add(course)
                db.flush()

                for s_idx, (s_title, s_desc, lessons) in enumerate(cdata["sections"], start=1):
                    sec = Section(course_id=course.id, title=s_title, description=s_desc, order_index=s_idx)
                    db.add(sec)
                    db.flush()
                    for l_idx, (l_title, l_desc, dur, is_prev) in enumerate(lessons, start=1):
                        db.add(
                            Lesson(
                                section_id=sec.id,
                                title=l_title,
                                description=l_desc,
                                duration_seconds=dur,
                                order_index=l_idx,
                                is_preview=is_prev,
                                video_storage_provider="local",
                            )
                        )

        # 6. Seed Comprehensive Placement Tests across all 5 Categories
        if db.query(Test).count() == 0:
            tests_seed = [
                {
                    "title": "Quantitative Aptitude: Percentages, Profit & Time",
                    "description": "Essential placement aptitude assessment covering Percentage, Profit and Loss, Time and Work, and Time, Speed and Distance.",
                    "category": "APTITUDE",
                    "subcategory": "Percentage, Profit & Loss, Time & Work",
                    "duration_minutes": 15,
                    "passing_marks": 3,
                    "questions": [
                        (
                            "A student scores 25% more marks than B. By what percentage are B's marks less than A's?",
                            None,
                            "mcq",
                            1,
                            "Let B = 100, then A = 125. Difference = 25. Percentage less = (25 / 125) * 100 = 20%.",
                            [("A", "25%", False), ("B", "20%", True), ("C", "16.67%", False), ("D", "22.5%", False)],
                        ),
                        (
                            "A shopkeeper sells an article at a profit of 20%. If the cost price is Rs. 500, what is the selling price?",
                            None,
                            "mcq",
                            1,
                            "SP = CP * (1 + 20/100) = 500 * 1.20 = Rs. 600.",
                            [("A", "Rs. 550", False), ("B", "Rs. 600", True), ("C", "Rs. 620", False), ("D", "Rs. 580", False)],
                        ),
                        (
                            "A can complete a piece of work in 12 days and B in 24 days. Working together, in how many days will they finish it?",
                            None,
                            "mcq",
                            1,
                            "Combined rate = 1/12 + 1/24 = 3/24 = 1/8 per day. Hence 8 days.",
                            [("A", "6 days", False), ("B", "8 days", True), ("C", "9 days", False), ("D", "10 days", False)],
                        ),
                        (
                            "A train 150 m long passes a pole in 15 seconds. What is the speed of the train in km/hr?",
                            None,
                            "mcq",
                            1,
                            "Speed = 150/15 = 10 m/s = 10 * (18/5) = 36 km/hr.",
                            [("A", "36 km/hr", True), ("B", "40 km/hr", False), ("C", "45 km/hr", False), ("D", "54 km/hr", False)],
                        ),
                        (
                            "Find the simple interest on Rs. 4,000 at 5% per annum for 3 years.",
                            None,
                            "mcq",
                            1,
                            "SI = (P * R * T) / 100 = (4000 * 5 * 3) / 100 = Rs. 600.",
                            [("A", "Rs. 500", False), ("B", "Rs. 600", True), ("C", "Rs. 650", False), ("D", "Rs. 720", False)],
                        ),
                    ],
                },
                {
                    "title": "Logical Reasoning: Series, Coding & Blood Relations",
                    "description": "Assess analytical reasoning skills across Number Series, Coding-Decoding, Blood Relations, and Direction Sense.",
                    "category": "LOGICAL REASONING",
                    "subcategory": "Number Series, Coding & Blood Relations",
                    "duration_minutes": 15,
                    "passing_marks": 2,
                    "questions": [
                        (
                            "Find the next number in the series: 3, 7, 15, 31, 63, ?",
                            None,
                            "mcq",
                            1,
                            "Each term follows (prev * 2) + 1: 63 * 2 + 1 = 127.",
                            [("A", "125", False), ("B", "127", True), ("C", "129", False), ("D", "131", False)],
                        ),
                        (
                            "If CODE is written as DPEF, how is LEARN written in that code?",
                            None,
                            "mcq",
                            1,
                            "Each letter is shifted forward by +1: L->M, E->F, A->B, R->S, N->O.",
                            [("A", "MFBSO", True), ("B", "MFBRO", False), ("C", "NFBSO", False), ("D", "MEBSO", False)],
                        ),
                        (
                            "Pointing to a photograph, Ravi said, 'She is the daughter of my grandfather's only son.' How is the girl related to Ravi?",
                            None,
                            "mcq",
                            1,
                            "Grandfather's only son is Ravi's father. His daughter is Ravi's sister.",
                            [("A", "Cousin", False), ("B", "Mother", False), ("C", "Sister", True), ("D", "Aunt", False)],
                        ),
                        (
                            "A person walks 5 km North, then turns right and walks 3 km, then turns right and walks 5 km. How far is he from the starting point?",
                            None,
                            "mcq",
                            1,
                            "Walking 5 km North, 3 km East, and 5 km South leaves him 3 km East of start.",
                            [("A", "3 km", True), ("B", "5 km", False), ("C", "8 km", False), ("D", "13 km", False)],
                        ),
                    ],
                },
                {
                    "title": "Verbal Ability: Grammar, Vocabulary & Sentence Correction",
                    "description": "Evaluate English proficiency for campus interviews and written rounds.",
                    "category": "VERBAL ABILITY",
                    "subcategory": "Grammar & Sentence Correction",
                    "duration_minutes": 10,
                    "passing_marks": 2,
                    "questions": [
                        (
                            "Choose the grammatically correct sentence:",
                            None,
                            "mcq",
                            1,
                            "'Neither ... nor' takes a singular verb when both subjects are singular ('is').",
                            [
                                ("A", "Neither the manager nor the clerk were present.", False),
                                ("B", "Neither the manager nor the clerk was present.", True),
                                ("C", "Neither the manager or the clerk was present.", False),
                                ("D", "Neither the manager nor the clerk are present.", False),
                            ],
                        ),
                        (
                            "Select the closest synonym for 'PRAGMATIC':",
                            None,
                            "mcq",
                            1,
                            "Pragmatic means dealing with things sensibly and realistically (practical).",
                            [("A", "Idealistic", False), ("B", "Practical", True), ("C", "Vague", False), ("D", "Stubborn", False)],
                        ),
                        (
                            "Fill in the blank: She has been working on this project _____ Monday.",
                            None,
                            "mcq",
                            1,
                            "'Since' is used with a specific starting point in time.",
                            [("A", "for", False), ("B", "from", False), ("C", "since", True), ("D", "during", False)],
                        ),
                    ],
                },
                {
                    "title": "Technical Fundamentals: Python, SQL, OS & DBMS",
                    "description": "Core CS technical assessment covering Python, SQL, DBMS, Operating Systems, and Computer Networks.",
                    "category": "TECHNICAL",
                    "subcategory": "Python, SQL, DBMS & OS",
                    "duration_minutes": 20,
                    "passing_marks": 3,
                    "questions": [
                        (
                            "Which SQL clause is used to filter groups created by GROUP BY?",
                            None,
                            "mcq",
                            1,
                            "WHERE filters rows before grouping; HAVING filters groups after aggregation.",
                            [("A", "WHERE", False), ("B", "HAVING", True), ("C", "ORDER BY", False), ("D", "DISTINCT", False)],
                        ),
                        (
                            "Which HTTP status code indicates that a resource was successfully created?",
                            None,
                            "mcq",
                            1,
                            "201 Created indicates a request succeeded and led to creation of a resource.",
                            [("A", "200", False), ("B", "201", True), ("C", "204", False), ("D", "409", False)],
                        ),
                        (
                            "In Operating Systems, which scheduling algorithm can cause starvation for long processes?",
                            None,
                            "mcq",
                            1,
                            "Shortest Job First (SJF) continuously prioritizes short jobs, potentially starving long processes.",
                            [("A", "Round Robin", False), ("B", "First Come First Served", False), ("C", "Shortest Job First", True), ("D", "FIFO", False)],
                        ),
                        (
                            "What does ACID stand for in Database Management Systems?",
                            None,
                            "mcq",
                            1,
                            "ACID stands for Atomicity, Consistency, Isolation, Durability.",
                            [
                                ("A", "Atomicity, Consistency, Isolation, Durability", True),
                                ("B", "Accuracy, Concurrency, Integrity, Durability", False),
                                ("C", "Atomicity, Concurrency, Isolation, Dependency", False),
                                ("D", "Availability, Consistency, Isolation, Durability", False),
                            ],
                        ),
                    ],
                },
                {
                    "title": "Programming & Output Prediction: Python & JavaScript",
                    "description": "Predefined coding logic and output prediction questions for Python and JavaScript interviews.",
                    "category": "PROGRAMMING",
                    "subcategory": "Python & JavaScript Output Prediction",
                    "duration_minutes": 20,
                    "passing_marks": 2,
                    "questions": [
                        (
                            "What is the output of the following Python snippet?",
                            "nums = [1, 2, 3, 4]\nres = [x * x for x in nums if x % 2 == 0]\nprint(res)",
                            "output_prediction",
                            2,
                            "Only even numbers (2 and 4) pass `x % 2 == 0`, producing [4, 16].",
                            [("A", "[1, 4, 9, 16]", False), ("B", "[4, 16]", True), ("C", "[2, 4]", False), ("D", "[1, 9]", False)],
                        ),
                        (
                            "What will be printed by this JavaScript code?",
                            "const a = [1, 2, 3];\nconst b = a.map(x => x + 1).filter(x => x > 2);\nconsole.log(b);",
                            "output_prediction",
                            2,
                            "map produces [2, 3, 4]; filter(> 2) keeps [3, 4].",
                            [("A", "[2, 3, 4]", False), ("B", "[3, 4]", True), ("C", "[2, 3]", False), ("D", "[4]", False)],
                        ),
                        (
                            "What is the time complexity of looking up a key in a Python dict on average?",
                            None,
                            "coding_mcq",
                            2,
                            "Python dictionaries use open-addressing hash tables with O(1) average lookup.",
                            [("A", "O(1)", True), ("B", "O(log n)", False), ("C", "O(n)", False), ("D", "O(n log n)", False)],
                        ),
                    ],
                },
            ]

            for tdata in tests_seed:
                total_marks = sum(q[3] for q in tdata["questions"])
                test = Test(
                    title=tdata["title"],
                    description=tdata["description"],
                    category=tdata["category"],
                    subcategory=tdata["subcategory"],
                    duration_minutes=tdata["duration_minutes"],
                    total_marks=total_marks,
                    passing_marks=tdata["passing_marks"],
                    is_published=True,
                    created_by=admin_user.id,
                    instructions="Answer all questions within the allocated time. You can mark questions for review and jump via the palette. The test auto-submits when the timer reaches zero.",
                )
                db.add(test)
                db.flush()

                for idx, (q_text, snippet, q_type, marks, expl, opts) in enumerate(tdata["questions"], start=1):
                    question = Question(
                        test_id=test.id,
                        question_text=q_text,
                        code_snippet=snippet,
                        question_type=q_type,
                        marks=marks,
                        explanation=expl,
                        order_index=idx,
                    )
                    for label, o_text, is_corr in opts:
                        question.options.append(
                            Option(option_label=label, option_text=o_text, is_correct=is_corr)
                        )
                    db.add(question)

        # 6. Seed the Two Core Resume Templates
        if db.query(ResumeTemplate).count() == 0:
            default_templates = [
                {
                    "role_label": "Classic Clean",
                    "slug": "classic-clean",
                    "badge": "Single Column Minimalist",
                    "target_audience": "both",
                    "title": "Professional Accountant",
                    "template_name": "classic",
                    "sample_full_name": "Sebastian Bennett",
                    "sample_email": "hello@reallygreatsite.com",
                    "sample_phone": "+123-456-7890",
                    "address": "123 Anywhere St., Any City",
                    "linkedin_url": "",
                    "github_url": "",
                    "portfolio_url": "",
                    "career_objective": "Motivated and results-driven professional with a strong foundation in financial analysis, reporting, and cross-functional collaboration. Adept at turning complex data into clear, actionable insights.",
                    "education": [
                        {"institution_name": "Borcelle University", "degree": "B.Com Accounting & Finance", "department": "Honors specialization in corporate accounting, audit compliance, and financial modeling.", "year_of_passing": "2026 - 2030", "score": "3.8 GPA", "order_index": 1},
                        {"institution_name": "Borcelle Business School", "degree": "Diploma in Financial Systems", "department": "Completed applied coursework in ledger automation, taxation, and reporting.", "year_of_passing": "2024 - 2026", "score": "3.9 GPA", "order_index": 2},
                    ],
                    "skills": [
                        {"category": "other", "skill_name": "Financial Analysis", "proficiency": "Advanced", "order_index": 1},
                        {"category": "other", "skill_name": "Public Speaking", "proficiency": "Advanced", "order_index": 2},
                        {"category": "other", "skill_name": "Budget Planning", "proficiency": "Advanced", "order_index": 3},
                        {"category": "other", "skill_name": "Project Management", "proficiency": "Advanced", "order_index": 4},
                        {"category": "other", "skill_name": "Problem Solving", "proficiency": "Advanced", "order_index": 5},
                        {"category": "other", "skill_name": "Team Leadership", "proficiency": "Advanced", "order_index": 6},
                    ],
                    "internships": [
                        {"company_name": "Rimberio Co.", "role": "Senior Accountant", "duration": "2033 - 2035", "description": "Led monthly financial close processes, reconciled multi-department budgets, and improved audit readiness.", "order_index": 1},
                        {"company_name": "Salford & Co.", "role": "Junior Accountant", "duration": "2030 - 2033", "description": "Prepared quarterly financial statements, automated expense tracking, and supported compliance reviews.", "order_index": 2},
                    ],
                    "projects": [],
                    "certifications": [],
                    "achievements": [],
                    "languages": [],
                    "reference_info": {},
                },
                {
                    "role_label": "Executive Timeline",
                    "slug": "executive-timeline",
                    "badge": "Navy Banner & Sidebar",
                    "target_audience": "both",
                    "title": "Marketing Manager",
                    "template_name": "executive",
                    "sample_full_name": "Richard Sanchez",
                    "sample_email": "hello@reallygreatsite.com",
                    "sample_phone": "+123-456-7890",
                    "address": "123 Anywhere St., Any City",
                    "linkedin_url": "",
                    "github_url": "",
                    "portfolio_url": "www.reallygreatsite.com",
                    "career_objective": "Strategic and results-oriented professional with extensive experience leading cross-functional teams, managing end-to-end initiatives, and building impactful programs with measurable growth.",
                    "education": [
                        {"institution_name": "Wardiere University", "degree": "Master of Business Management", "department": "School of Business", "year_of_passing": "2029 - 2031", "score": "3.8 / 4.0", "order_index": 1},
                        {"institution_name": "Wardiere University", "degree": "Bachelor of Business", "department": "School of Business", "year_of_passing": "2025 - 2029", "score": "3.8 / 4.0", "order_index": 2},
                    ],
                    "skills": [
                        {"category": "other", "skill_name": "Project Management", "proficiency": "Advanced", "order_index": 1},
                        {"category": "other", "skill_name": "Public Relations", "proficiency": "Advanced", "order_index": 2},
                        {"category": "other", "skill_name": "Teamwork", "proficiency": "Advanced", "order_index": 3},
                        {"category": "other", "skill_name": "Time Management", "proficiency": "Advanced", "order_index": 4},
                        {"category": "other", "skill_name": "Leadership", "proficiency": "Advanced", "order_index": 5},
                        {"category": "other", "skill_name": "Critical Thinking", "proficiency": "Advanced", "order_index": 6},
                    ],
                    "internships": [
                        {"company_name": "Borcelle Studio", "role": "Marketing Manager & Specialist", "duration": "2030 - PRESENT", "description": "Develop and execute comprehensive marketing strategies and campaigns.\nLead, mentor, and manage a high-performing team to drive brand growth.\nMonitor brand consistency across channels and marketing materials.", "order_index": 1},
                        {"company_name": "Fauget Studio", "role": "Marketing Manager & Specialist", "duration": "2025 - 2029", "description": "Create and manage marketing budgets ensuring efficient allocation of resources.\nOversee market research to identify emerging trends and customer needs.", "order_index": 2},
                    ],
                    "projects": [],
                    "certifications": [],
                    "achievements": [],
                    "languages": [
                        {"language": "English", "proficiency": "Fluent"},
                        {"language": "Tamil", "proficiency": "Native"},
                    ],
                    "reference_info": {
                        "name": "Estelle Darcy",
                        "role": "Wardiere Inc. / CTO",
                        "phone": "123-456-7890",
                        "email": "hello@reallygreatsite.com",
                    },
                },
            ]
            for tpl_data in default_templates:
                db.add(ResumeTemplate(**tpl_data, is_active=True, created_by=admin_user.id))

        db.commit()
    finally:
        if own_session:
            db.close()


if __name__ == "__main__":
    seed_database()
    print("Database seeded successfully.")
